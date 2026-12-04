-- Registering this device for alerts, when the browser was last registered
-- under a different MyDay account.
--
-- A push endpoint belongs to a browser, not to an account, and is unique in
-- myday_family_devices. When a second account signs in on the same browser,
-- the client's upsert hits the first account's row, and row-level security
-- (correctly) refuses to let one account update another's row:
--   "new row violates row-level security policy (USING expression)".
--
-- This function hands the endpoint to whoever is signed in now. Holding the
-- subscription is the proof: endpoints are long, unguessable capability URLs
-- that only the browser that created them knows. Handing it over is also the
-- right outcome — the previous account must stop sending alerts to a device
-- someone else is now using.
create or replace function public.myday_register_device(
  p_label text,
  p_subscription jsonb,
  p_platform text default null,
  p_installed boolean default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  ep text := p_subscription->>'endpoint';
begin
  if me is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  if ep is null or ep !~ '^https://' or char_length(ep) > 2048 then
    raise exception 'not a push subscription' using errcode = '22023';
  end if;
  if pg_column_size(p_subscription) > 8192 then
    raise exception 'subscription too large' using errcode = '22023';
  end if;

  delete from public.myday_family_devices where endpoint = ep and user_id <> me;

  insert into public.myday_family_devices
    (user_id, label, endpoint, subscription, platform, installed, push_enabled, last_error)
  values (me, left(p_label, 120), ep, p_subscription, left(p_platform, 40), p_installed, true, null)
  on conflict (endpoint) do update set
    label = excluded.label,
    subscription = excluded.subscription,
    platform = excluded.platform,
    installed = excluded.installed,
    push_enabled = true,
    last_error = null;
end $$;

revoke all on function public.myday_register_device(text, jsonb, text, boolean) from public, anon;
grant execute on function public.myday_register_device(text, jsonb, text, boolean) to authenticated;
