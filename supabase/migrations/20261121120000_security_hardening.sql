-- =====================================================================
-- 2026-11-21 — security hardening (review of the live database state).
--
-- Additive and idempotent: safe to re-run, rewrites no health data, and was
-- checked against the live project before it was written (no existing row
-- violates any constraint or trigger added here).
--
--  1. Least-privilege table grants. Every myday_* table carried the Supabase
--     default "ALL to anon" grant. RLS blocked it (all policies are
--     `to authenticated`), but a single permissive policy added later would
--     have exposed health data to the public API. anon now has nothing;
--     authenticated loses TRUNCATE/TRIGGER/REFERENCES (TRUNCATE ignores RLS);
--     server-only tables (VAPID private key, action tokens, rate-limit
--     counters, guardian account links) lose every client grant.
--  2. Function hygiene: myday_sync_medication_doses was still executable by
--     PUBLIC/anon; the guardian code generator now uses a CSPRNG.
--  3. Same-owner checks for cross-row references. A foreign key bypasses RLS,
--     so a user could attach their own dose/refill row to ANOTHER user's
--     medication id (or a medicine to another user's contact) and have
--     service-role code (push senders, guardian dashboard) join that other
--     user's medicine name into their data.
--  4. Push endpoints must be https (the sender POSTs to them). The edge
--     functions additionally allow only known Web Push hosts.
--  5. A generic rate limiter for sign-up and the AI helper.
--  6. The public avatar bucket no longer lets anyone LIST every object
--     (which disclosed every user id that has a photo); public URLs still work.
--  7. The cron jobs now authenticate to the edge functions with a shared
--     secret read from Supabase Vault (`myday_cron_secret`). Until that vault
--     secret AND the CRON_SECRET function secret are set to the same value,
--     the redeployed cron functions refuse the calls — see the deploy notes.
-- =====================================================================

-- ---------- 1. grants ----------
do $$
declare t text;
begin
  for t in
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm') and c.relname like 'myday\_%'
  loop
    execute format('revoke all on table public.%I from anon', t);
    execute format('revoke truncate, trigger, references on table public.%I from authenticated', t);
  end loop;
end $$;

-- Server-only: only the service role (edge functions, cron) touches these.
revoke all on table public.myday_push_config        from anon, authenticated;
revoke all on table public.myday_dose_action_tokens from anon, authenticated;
revoke all on table public.myday_join_attempts      from anon, authenticated;
revoke all on table public.myday_guardian_accounts  from anon, authenticated;
-- The delivery log is read-only for its owner (settings screen); only the
-- senders write it.
revoke insert, update, delete on table public.myday_notification_log from authenticated;

-- ---------- 2. functions ----------
revoke all on function public.myday_sync_medication_doses(uuid, text) from public, anon;
grant execute on function public.myday_sync_medication_doses(uuid, text) to authenticated;

-- Same contract as 0007 (a 6-digit code not currently in use), but drawn from
-- gen_random_uuid(), which is backed by the server's CSPRNG, instead of
-- random(), which is a seeded PRNG. The first 12 hex digits of a v4 UUID are
-- fully random; 48 bits mod 900000 has negligible bias. CREATE OR REPLACE
-- keeps the existing grants (authenticated needs it: it is a column default).
create or replace function public.myday_new_guardian_code()
returns text language plpgsql security definer set search_path = public as $$
declare c text; tries int := 0; n bigint;
begin
  loop
    n := ('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))::bit(48)::bigint;
    c := (100000 + (n % 900000))::text;
    exit when not exists (select 1 from myday_guardians where code = c);
    tries := tries + 1;
    if tries > 60 then raise exception 'could not allocate a guardian code'; end if;
  end loop;
  return c;
end $$;
revoke all on function public.myday_new_guardian_code() from public, anon;
grant execute on function public.myday_new_guardian_code() to authenticated;

-- ---------- 3. same-owner references ----------
-- SECURITY DEFINER so the check sees the real owner of the referenced row
-- (under the caller's RLS another user's row would simply look missing, which
-- would also reject — but definer makes the rule independent of policies).
-- errcode 23503 = foreign_key_violation, which is what the app already treats
-- a bad reference as.
create or replace function public.myday_check_same_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name in ('myday_doses', 'myday_refills') then
    if not exists (select 1 from public.myday_medications m
                    where m.id = new.medication_id and m.user_id = new.user_id) then
      raise exception 'medication does not belong to this account' using errcode = '23503';
    end if;
  elsif tg_table_name = 'myday_medications' then
    if new.pharmacy_contact_id is not null and not exists (
         select 1 from public.myday_contacts c where c.id = new.pharmacy_contact_id and c.user_id = new.user_id) then
      raise exception 'pharmacy contact does not belong to this account' using errcode = '23503';
    end if;
    if new.prescriber_contact_id is not null and not exists (
         select 1 from public.myday_contacts c where c.id = new.prescriber_contact_id and c.user_id = new.user_id) then
      raise exception 'prescriber contact does not belong to this account' using errcode = '23503';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists t_myday_doses_owner on public.myday_doses;
create trigger t_myday_doses_owner
  before insert or update of medication_id, user_id on public.myday_doses
  for each row execute function public.myday_check_same_owner();

drop trigger if exists t_myday_refills_owner on public.myday_refills;
create trigger t_myday_refills_owner
  before insert or update of medication_id, user_id on public.myday_refills
  for each row execute function public.myday_check_same_owner();

drop trigger if exists t_myday_medications_owner on public.myday_medications;
create trigger t_myday_medications_owner
  before insert or update of pharmacy_contact_id, prescriber_contact_id, user_id on public.myday_medications
  for each row execute function public.myday_check_same_owner();

-- ---------- 4. push endpoints ----------
-- NOT VALID: enforced for new and edited rows (every live row already passes).
do $$ begin
  alter table public.myday_family_devices add constraint myday_family_devices_endpoint_https
    check (endpoint ~ '^https://' and char_length(endpoint) <= 2048) not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.myday_guardian_devices add constraint myday_guardian_devices_endpoint_https
    check (endpoint is null or (endpoint ~ '^https://' and char_length(endpoint) <= 2048)) not valid;
exception when duplicate_object then null; end $$;

-- ---------- 5. generic rate limiter ----------
create table if not exists public.myday_rate_limits (
  bucket text not null,
  key text not null,
  attempts integer not null default 0,
  window_start timestamptz not null default now(),
  primary key (bucket, key)
);
alter table public.myday_rate_limits enable row level security;
-- RLS on, no policy, no grants: service role only.
revoke all on table public.myday_rate_limits from anon, authenticated;

-- Counts one hit in a fixed window and returns true when the caller is OVER
-- the limit. Separate from myday_join_rate_limited so sign-up and AI traffic
-- never touch the guardian-code global breaker.
create or replace function public.myday_rate_hit(
  p_bucket text, p_key text, p_max integer, p_window_seconds integer
) returns boolean language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if p_bucket is null or p_key is null or p_max is null or p_window_seconds is null then
    return true;
  end if;
  insert into myday_rate_limits as r (bucket, key, attempts, window_start)
  values (left(p_bucket, 40), left(p_key, 128), 1, now())
  on conflict (bucket, key) do update
    set attempts = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                        then 1 else r.attempts + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                            then now() else r.window_start end
  returning attempts into n;
  return n > p_max;
end $$;
revoke all on function public.myday_rate_hit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.myday_rate_hit(text, text, integer, integer) to service_role;

create or replace function public.myday_prune_rate_limits()
returns void language sql security definer set search_path = public as $$
  delete from myday_rate_limits where window_start < now() - interval '2 days';
  delete from myday_join_attempts where window_start < now() - interval '2 days' and client_key <> '__global__';
$$;
revoke all on function public.myday_prune_rate_limits() from public, anon, authenticated;
grant execute on function public.myday_prune_rate_limits() to service_role;

-- ---------- 6. avatar bucket ----------
-- A public bucket serves /object/public/... without consulting RLS, so the
-- photos still display. What the old `to public` SELECT policy added was the
-- ability for ANYONE to list the bucket. Owners keep SELECT on their own
-- folder because upload with upsert needs it.
drop policy if exists myday_avatars_read on storage.objects;
create policy myday_avatars_read on storage.objects for select to authenticated
  using (bucket_id = 'myday-avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists myday_avatars_update on storage.objects;
create policy myday_avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'myday-avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'myday-avatars' and (storage.foldername(name))[1] = auth.uid()::text);
-- Images only (no SVG/HTML that would render as a page on the storage
-- origin), and a size cap. Live objects are JPEG/PNG under 3 MB.
update storage.buckets
   set file_size_limit = 10485760,
       allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif','image/avif']
 where id = 'myday-avatars';

-- ---------- 7. cron -> edge functions with a shared secret ----------
-- The secret lives in Vault, never in this file:
--   select vault.create_secret('<long random value>', 'myday_cron_secret');
-- and the same value is set as the CRON_SECRET edge-function secret.
do $$ begin perform cron.unschedule('myday-missed-dose-check'); exception when others then null; end $$;
select cron.schedule('myday-missed-dose-check', '*/5 * * * *', $job$
  select net.http_post(
    url := 'https://cthpunnnkdgukuogyvxm.supabase.co/functions/v1/missed-dose-check',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'myday_cron_secret' limit 1), '')),
    body := '{}'::jsonb);
$job$);

do $$ begin perform cron.unschedule('myday-send-reminders'); exception when others then null; end $$;
select cron.schedule('myday-send-reminders', '*/5 * * * *', $job$
  select net.http_post(
    url := 'https://cthpunnnkdgukuogyvxm.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'myday_cron_secret' limit 1), '')),
    body := '{}'::jsonb);
$job$);

do $$ begin perform cron.unschedule('myday-daily-summary'); exception when others then null; end $$;
select cron.schedule('myday-daily-summary', '0 * * * *', $job$
  select net.http_post(
    url := 'https://cthpunnnkdgukuogyvxm.supabase.co/functions/v1/daily-summary',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'myday_cron_secret' limit 1), '')),
    body := '{}'::jsonb);
$job$);

do $$ begin perform cron.unschedule('myday-prune-notification-log'); exception when others then null; end $$;
select cron.schedule('myday-prune-notification-log', '17 4 * * *', $job$
  select myday_prune_notification_log(); select myday_prune_dose_action_tokens(); select myday_prune_rate_limits();
$job$);
