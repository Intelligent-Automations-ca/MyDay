-- =====================================================================
-- 2026-11-22 - security hardening, second pass. Idempotent; no data rewritten.
-- Found by re-checking the LIVE catalogs after 20261121120000 was applied.
--
--  1. public.marktracker_data (the MarkTracker app shares this project) still
--     had the Supabase default "ALL to anon" and TRUNCATE/TRIGGER/REFERENCES
--     to authenticated. RLS blocks anon (every policy is `to authenticated`),
--     but TRUNCATE ignores RLS, and sign-up on this project is open, so any
--     account holder would hold a privilege that can empty every user's rows.
--     MarkTracker's own policies and marktracker_delete_account() are untouched.
--  2. Trigger / event-trigger functions were executable by PUBLIC and anon
--     (myday_check_same_owner, myday_set_updated_at, rls_auto_enable). They
--     cannot be called as RPC (they return trigger), but nothing should be
--     executable by anon that does not have to be. Triggers do not need EXECUTE
--     at fire time, so this does not affect them.
--  3. Guardian codes must be exactly six digits. A row owner can write the
--     `code` column directly (policy myday_guardians_own), so a malformed or
--     squatted value is possible; NOT VALID = checked for new/edited rows only.
-- =====================================================================

-- 1
revoke all on table public.marktracker_data from anon;
revoke truncate, trigger, references on table public.marktracker_data from authenticated;

-- 2
revoke all on function public.myday_check_same_owner() from public, anon, authenticated;
revoke all on function public.myday_set_updated_at()   from public, anon, authenticated;
do $$ begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke all on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;

-- 3
do $$ begin
  alter table public.myday_guardians add constraint myday_guardians_code_six_digits
    check (code is null or code ~ '^[0-9]{6}$') not valid;
exception when duplicate_object then null; end $$;
