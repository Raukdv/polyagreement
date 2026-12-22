-- Fix: the deployed reminder trigger was an earlier draft that, on every
-- update, put back the old next_run_on and last_sent_at. So the daily job
-- could not reschedule a reminder after sending it: once due, it would stay
-- due and send every day. (It also undid manual test updates.)
--
-- Clients cannot write next_run_on, last_sent_at, space_id or user_id anyway
-- (column grants: only frequency_days and title), so the trigger only needs
-- to schedule on insert and when the frequency changes. Same as the version
-- in 20261225000000_reminders.sql.

create or replace function public.schedule_space_reminder()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.frequency_days is distinct from old.frequency_days then
    new.next_run_on := current_date + new.frequency_days;
  end if;
  new.title := nullif(trim(coalesce(new.title, '')), '');
  return new;
end;
$$;

revoke execute on function public.schedule_space_reminder() from public, anon, authenticated;
