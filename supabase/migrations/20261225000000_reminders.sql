-- PolyAgreement: personal reminders per space.
-- Run in the Supabase SQL Editor after 20261224000000_negotiations.sql.
--
-- Rules:
--   * Personal: each member turns on their own reminder for a space; it
--     reaches only them. Leaving the space removes it.
--   * Fixed frequencies: every 7, 15 or 30 days. Optional short title
--     (null = the app shows "Review agreements" in the person's language).
--   * One pg_cron job runs once a day (13:00 UTC) and creates a "reminder"
--     notification for every reminder that is due, then schedules the next
--     one. Missed days are caught up on the next run. Email delivery will
--     be added to the same job when an email provider is connected.
--   * Clients only choose frequency and title; the schedule is computed by
--     the database.

-- ---------------------------------------------------------------------------
-- Notifications: reminder type + short detail text
-- ---------------------------------------------------------------------------

alter table public.notifications
  add column detail text check (char_length(detail) <= 200);

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (
  type in (
    'space_added', 'agreement_added', 'base_added', 'note_added',
    'negotiation_requested', 'negotiation_accepted', 'negotiation_rejected',
    'reminder'
  )
);

-- notify() gains an optional detail. Drop the old signature first so the
-- existing 5-argument calls resolve to the new one without ambiguity.
drop function public.notify(uuid, text, uuid, uuid, uuid);

create or replace function public.notify(
  p_user_id uuid,
  p_type text,
  p_space_id uuid,
  p_agreement_id uuid,
  p_actor_id uuid,
  p_detail text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Never notify people about their own actions.
  if p_user_id is null or p_user_id = p_actor_id then
    return;
  end if;

  update public.notifications n
  set count = n.count + 1,
      actor_id = p_actor_id,
      detail = p_detail,
      created_at = now()
  where n.user_id = p_user_id
    and n.type = p_type
    and n.space_id = p_space_id
    and n.agreement_id is not distinct from p_agreement_id
    and n.read_at is null;

  if not found then
    insert into public.notifications (user_id, type, space_id, agreement_id, actor_id, detail)
    values (p_user_id, p_type, p_space_id, p_agreement_id, p_actor_id, p_detail);
  end if;

  delete from public.notifications n
  where n.user_id = p_user_id
    and (
      (n.read_at is not null and n.created_at < now() - interval '30 days')
      or n.created_at < now() - interval '90 days'
    );
end;
$$;

revoke execute on function public.notify(uuid, text, uuid, uuid, uuid, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table public.space_reminders (
  space_id uuid not null,
  user_id uuid not null default auth.uid(),
  frequency_days integer not null check (frequency_days in (7, 15, 30)),
  title text check (char_length(trim(title)) between 1 and 80),
  -- Computed by a trigger (never trusted from the client).
  next_run_on date not null default current_date,
  last_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (space_id, user_id),
  -- Must be a member; removed automatically when they leave the space.
  foreign key (space_id, user_id) references public.space_members (space_id, user_id) on delete cascade
);

create index space_reminders_due_idx on public.space_reminders (next_run_on);
create index space_reminders_user_idx on public.space_reminders (user_id);

create trigger space_reminders_set_updated_at
before update on public.space_reminders
for each row execute function public.set_updated_at();

-- The first reminder arrives one full period after turning it on; changing
-- the frequency restarts the count from today. Clients cannot write
-- next_run_on, last_sent_at, space_id or user_id on update (column grants).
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

create trigger space_reminders_schedule
before insert or update on public.space_reminders
for each row execute function public.schedule_space_reminder();

-- ---------------------------------------------------------------------------
-- Daily job
-- ---------------------------------------------------------------------------

-- Sends every due reminder and schedules the next one. Returns how many
-- were sent. Runs as the job owner; no caller can execute it.
create or replace function public.run_due_reminders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_sent integer := 0;
begin
  for r in
    select sr.space_id, sr.user_id, sr.frequency_days, sr.title
    from public.space_reminders sr
    where sr.next_run_on <= current_date
  loop
    perform public.notify(r.user_id, 'reminder', r.space_id, null, null, r.title);
    v_sent := v_sent + 1;
  end loop;

  -- Next run: one period after today (missed days are not piled up).
  update public.space_reminders sr
  set next_run_on = current_date + sr.frequency_days,
      last_sent_at = now()
  where sr.next_run_on <= current_date;

  return v_sent;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------

revoke execute on function public.schedule_space_reminder() from public, anon, authenticated;
revoke execute on function public.run_due_reminders() from public, anon, authenticated;

revoke all on table public.space_reminders from anon, authenticated;
grant select, delete on table public.space_reminders to authenticated;
grant insert (space_id, frequency_days, title) on table public.space_reminders to authenticated;
grant update (frequency_days, title) on table public.space_reminders to authenticated;

alter table public.space_reminders enable row level security;

create policy "space_reminders_select_own"
on public.space_reminders for select to authenticated
using (user_id = (select auth.uid()));

create policy "space_reminders_insert_own"
on public.space_reminders for insert to authenticated
with check (user_id = (select auth.uid()) and public.is_space_member(space_id));

create policy "space_reminders_update_own"
on public.space_reminders for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "space_reminders_delete_own"
on public.space_reminders for delete to authenticated
using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Schedule (pg_cron, included in Supabase Free)
-- ---------------------------------------------------------------------------

create extension if not exists pg_cron with schema pg_catalog;

-- Same name again replaces the existing job, so re-running is safe.
select cron.schedule(
  'polyagreement-daily-reminders',
  '0 13 * * *',
  $$select public.run_due_reminders();$$
);
