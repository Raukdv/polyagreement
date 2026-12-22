-- PolyAgreement: in-app notifications.
-- Run in the Supabase SQL Editor after 20261222000000_agreement_participants_and_notes.sql.
--
-- Rules (see guides/notification-rules.md):
--   * Created only by database triggers, never by the client.
--   * Nobody is notified about their own action.
--   * No duplicates: an unread notification for the same person, event and
--     space/agreement is bumped (count + 1, newest actor, newest time).
--   * Each person reads, marks as read and deletes only their own.
--   * Marked as read when clicked or with "mark all as read".
--   * Read notifications older than 30 days and any older than 90 days are
--     pruned when new ones arrive for that person.
--
-- Events:
--   space_added      someone added you to a space
--   agreement_added  someone added you to an agreement
--   base_added       a new base agreement in one of your spaces
--   note_added       a shared note on an agreement you are involved in

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('space_added', 'agreement_added', 'base_added', 'note_added')),
  space_id uuid not null references public.spaces (id) on delete cascade,
  agreement_id uuid references public.agreements (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  count integer not null default 1 check (count >= 1),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_user_unread_idx on public.notifications (user_id) where read_at is null;
create index notifications_space_idx on public.notifications (space_id);
create index notifications_agreement_idx on public.notifications (agreement_id);
create index notifications_actor_idx on public.notifications (actor_id);

-- ---------------------------------------------------------------------------
-- Internal helper: create or bump one notification
-- ---------------------------------------------------------------------------

create or replace function public.notify(
  p_user_id uuid,
  p_type text,
  p_space_id uuid,
  p_agreement_id uuid,
  p_actor_id uuid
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
      created_at = now()
  where n.user_id = p_user_id
    and n.type = p_type
    and n.space_id = p_space_id
    and n.agreement_id is not distinct from p_agreement_id
    and n.read_at is null;

  if not found then
    insert into public.notifications (user_id, type, space_id, agreement_id, actor_id)
    values (p_user_id, p_type, p_space_id, p_agreement_id, p_actor_id);
  end if;

  delete from public.notifications n
  where n.user_id = p_user_id
    and (
      (n.read_at is not null and n.created_at < now() - interval '30 days')
      or n.created_at < now() - interval '90 days'
    );
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Added to a space (the owner joining their own new space is skipped by notify).
create or replace function public.notify_space_member_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.notify(new.user_id, 'space_added', new.space_id, null, auth.uid());
  return new;
end;
$$;

create trigger space_members_notify_added
after insert on public.space_members
for each row execute function public.notify_space_member_added();

-- Leaving a space (or being removed) clears its notifications for that person.
create or replace function public.clear_space_notifications()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.notifications n
  where n.user_id = old.user_id and n.space_id = old.space_id;
  return old;
end;
$$;

create trigger space_members_clear_notifications
after delete on public.space_members
for each row execute function public.clear_space_notifications();

-- Added to an agreement.
create or replace function public.notify_agreement_participant_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.notify(new.user_id, 'agreement_added', new.space_id, new.agreement_id, auth.uid());
  return new;
end;
$$;

create trigger agreement_participants_notify_added
after insert on public.agreement_participants
for each row execute function public.notify_agreement_participant_added();

-- Removed from an agreement: its notifications go too (its notes are no
-- longer visible to that person).
create or replace function public.clear_agreement_notifications()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.notifications n
  where n.user_id = old.user_id and n.agreement_id = old.agreement_id;
  return old;
end;
$$;

create trigger agreement_participants_clear_notifications
after delete on public.agreement_participants
for each row execute function public.clear_agreement_notifications();

-- New base agreement: everyone else in the space.
create or replace function public.notify_base_agreement_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member uuid;
begin
  if new.category <> 'base' then
    return new;
  end if;

  for v_member in
    select m.user_id from public.space_members m where m.space_id = new.space_id
  loop
    perform public.notify(v_member, 'base_added', new.space_id, new.id, new.author_id);
  end loop;

  return new;
end;
$$;

create trigger agreements_notify_base_added
after insert on public.agreements
for each row execute function public.notify_base_agreement_added();

-- New shared note: everyone who can read it except its author.
--   base agreement -> every space member
--   otherwise      -> agreement author + participants
create or replace function public.notify_note_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_category text;
  v_author uuid;
  v_user uuid;
begin
  if new.is_private then
    return new;
  end if;

  select a.category, a.author_id
  into v_category, v_author
  from public.agreements a
  where a.id = new.agreement_id;

  for v_user in
    select m.user_id
    from public.space_members m
    where v_category = 'base' and m.space_id = new.space_id
    union
    select v_author where v_category <> 'base'
    union
    select p.user_id
    from public.agreement_participants p
    where v_category <> 'base' and p.agreement_id = new.agreement_id
  loop
    perform public.notify(v_user, 'note_added', new.space_id, new.agreement_id, new.author_id);
  end loop;

  return new;
end;
$$;

create trigger agreement_notes_notify_added
after insert on public.agreement_notes
for each row execute function public.notify_note_added();

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------

revoke execute on function public.notify(uuid, text, uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.notify_space_member_added() from public, anon, authenticated;
revoke execute on function public.clear_space_notifications() from public, anon, authenticated;
revoke execute on function public.notify_agreement_participant_added() from public, anon, authenticated;
revoke execute on function public.clear_agreement_notifications() from public, anon, authenticated;
revoke execute on function public.notify_base_agreement_added() from public, anon, authenticated;
revoke execute on function public.notify_note_added() from public, anon, authenticated;

revoke all on table public.notifications from anon, authenticated;
grant select, delete on table public.notifications to authenticated;
-- Only the read mark can change.
grant update (read_at) on table public.notifications to authenticated;

alter table public.notifications enable row level security;

create policy "notifications_select_own"
on public.notifications for select to authenticated
using (user_id = (select auth.uid()));

create policy "notifications_update_own"
on public.notifications for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "notifications_delete_own"
on public.notifications for delete to authenticated
using (user_id = (select auth.uid()));
