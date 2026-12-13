-- Missed-dose window: default 2 hours instead of 1.
--
-- A dose now reads "Dose not recorded" two hours after its scheduled time,
-- not one, so fewer doses get flagged while someone is still getting to them.
-- New profiles get 120. Profiles still on the old default (60) move to 120;
-- anyone who picked 15 or 30 minutes, or a medicine with its own window
-- (alert_window_override), keeps their choice. 120 is already one of the
-- choices in Alerts settings, so this only changes the starting value.
alter table public.myday_profiles alter column alert_window_minutes set default 120;
update public.myday_profiles set alert_window_minutes = 120 where alert_window_minutes = 60;
