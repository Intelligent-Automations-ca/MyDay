-- One browser, two accounts: the second sign-in takes the device over instead
-- of failing row-level security. Fixtures are rolled back.
begin;
reset role;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'device-a@example.test'),
  ('00000000-0000-0000-0000-0000000000d1', 'device-b@example.test');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select public.myday_register_device('iPhone', '{"endpoint":"https://push.example.test/abc","keys":{"p256dh":"x","auth":"y"}}', 'ios', true);
-- Registering again on the same account just refreshes the row.
select public.myday_register_device('iPhone (home)', '{"endpoint":"https://push.example.test/abc","keys":{"p256dh":"x","auth":"y"}}', 'ios', true);
do $$ begin
  assert (select count(*) from myday_family_devices) = 1, 'one row for one browser';
  assert (select label from myday_family_devices) = 'iPhone (home)', 'label refreshed';
end $$;

-- The plain upsert the app used to send is what failed; prove it still does,
-- so the function is what fixes it, not a loosened policy.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
create function pg_temp.refused(q text) returns boolean language plpgsql as $$
begin execute q; return false; exception when insufficient_privilege or unique_violation then return true; end $$;
do $$ begin
  assert pg_temp.refused($q$insert into myday_family_devices (label, endpoint, subscription) values ('x', 'https://push.example.test/abc', '{}') on conflict (endpoint) do update set label = excluded.label$q$),
    'another account cannot update the row directly';
end $$;

select public.myday_register_device('Tablet', '{"endpoint":"https://push.example.test/abc","keys":{"p256dh":"x","auth":"y"}}');
do $$ begin
  assert (select count(*) from myday_family_devices) = 1, 'the second account now sees the device';
  assert (select push_enabled from myday_family_devices), 'and it is enabled';
end $$;

-- The first account no longer has it, so its alerts stop going there.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
do $$ begin
  assert (select count(*) from myday_family_devices) = 0, 'old account lost the device';
end $$;

create function pg_temp.bad(q text) returns boolean language plpgsql as $$
begin execute q; return false; exception when invalid_parameter_value then return true; end $$;
do $$ begin
  assert pg_temp.bad($q$select public.myday_register_device('x', '{"endpoint":"http://insecure.test/1"}')$q$), 'https only';
  assert pg_temp.bad($q$select public.myday_register_device('x', '{}')$q$), 'needs an endpoint';
end $$;

reset role;
set local role anon;
do $$ begin
  begin
    perform public.myday_register_device('x', '{"endpoint":"https://push.example.test/zzz"}');
    assert false, 'anon must not register devices';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
