-- PolyAgreement: people involved in each agreement + independent notes.
-- Run in the Supabase SQL Editor after 20261221000000_init.sql.
--
-- Participants (agreement_participants):
--   * Only for negotiable, non_negotiable and boundary agreements.
--     Base agreements apply to the whole space.
--   * The agreement's author is always involved (implicitly, no row).
--   * Participants must be members of the space; leaving the space
--     removes them from its agreements.
--   * Every space member can see who is involved.
--   * The author or the space owner adds/removes people; a participant
--     can remove themselves.
--
-- Notes (agreement_notes), any number per agreement:
--   * Base agreement: every space member can read and add notes.
--   * Other agreements: only the author and the participants.
--   * Private notes (is_private): only their author can read them.
--   * Only the author edits. Delete: the author, or the space owner for
--     shared notes they can see.

-- ---------------------------------------------------------------------------
-- agreement_participants
-- ---------------------------------------------------------------------------

create table public.agreement_participants (
  agreement_id uuid not null references public.agreements (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- Copied from the agreement by a trigger (never trusted from the client).
  space_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (agreement_id, user_id),
  -- Must be a member of the space; removed automatically when they leave it.
  foreign key (space_id, user_id) references public.space_members (space_id, user_id) on delete cascade
);

create index agreement_participants_user_idx on public.agreement_participants (user_id);
create index agreement_participants_space_user_idx on public.agreement_participants (space_id, user_id);

-- space_id comes from the agreement; base agreements take no participants;
-- the author is already involved.
create or replace function public.prepare_agreement_participant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_category text;
  v_author uuid;
begin
  select a.space_id, a.category, a.author_id
  into new.space_id, v_category, v_author
  from public.agreements a
  where a.id = new.agreement_id;

  if new.space_id is null then
    raise exception 'agreement not found';
  end if;
  if v_category = 'base' then
    raise exception 'base agreements apply to the whole space';
  end if;
  if new.user_id = v_author then
    raise exception 'the author is already involved';
  end if;

  return new;
end;
$$;

create trigger agreement_participants_prepare
before insert on public.agreement_participants
for each row execute function public.prepare_agreement_participant();

-- Rows are only inserted or deleted, never moved.
create or replace function public.block_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'rows in % cannot be updated', tg_table_name;
end;
$$;

create trigger agreement_participants_no_update
before update on public.agreement_participants
for each row execute function public.block_update();

-- ---------------------------------------------------------------------------
-- agreement_notes
-- ---------------------------------------------------------------------------

create table public.agreement_notes (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.agreements (id) on delete cascade,
  -- Copied from the agreement by a trigger (never trusted from the client).
  space_id uuid not null references public.spaces (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 4000),
  is_private boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index agreement_notes_agreement_idx on public.agreement_notes (agreement_id, created_at);
create index agreement_notes_space_idx on public.agreement_notes (space_id);
create index agreement_notes_author_idx on public.agreement_notes (author_id);

create trigger agreement_notes_set_updated_at
before update on public.agreement_notes
for each row execute function public.set_updated_at();

create or replace function public.set_agreement_note_space()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select a.space_id into new.space_id
  from public.agreements a
  where a.id = new.agreement_id;

  if new.space_id is null then
    raise exception 'agreement not found';
  end if;

  return new;
end;
$$;

create trigger agreement_notes_set_space
before insert on public.agreement_notes
for each row execute function public.set_agreement_note_space();

-- A note cannot move to another agreement or change author.
create or replace function public.guard_agreement_note_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.agreement_id <> old.agreement_id
     or new.space_id <> old.space_id
     or new.author_id <> old.author_id then
    raise exception 'agreement_id, space_id and author_id are immutable';
  end if;
  return new;
end;
$$;

create trigger agreement_notes_guard_update
before update on public.agreement_notes
for each row execute function public.guard_agreement_note_update();

-- ---------------------------------------------------------------------------
-- Access helpers (security definer avoids RLS recursion)
-- ---------------------------------------------------------------------------

-- Author of the agreement or owner of its space.
create or replace function public.can_manage_agreement(p_agreement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.agreements a
    join public.spaces s on s.id = a.space_id
    where a.id = p_agreement_id
      and (a.author_id = (select auth.uid()) or s.owner_id = (select auth.uid()))
  );
$$;

-- Can read and write notes: space member and (base agreement, author or participant).
create or replace function public.is_agreement_involved(p_agreement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.agreements a
    join public.space_members m
      on m.space_id = a.space_id and m.user_id = (select auth.uid())
    where a.id = p_agreement_id
      and (
        a.category = 'base'
        or a.author_id = (select auth.uid())
        or exists (
          select 1 from public.agreement_participants p
          where p.agreement_id = a.id and p.user_id = (select auth.uid())
        )
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- Privileges: authenticated only; RLS decides rows.
-- ---------------------------------------------------------------------------

revoke execute on function public.prepare_agreement_participant() from public, anon, authenticated;
revoke execute on function public.set_agreement_note_space() from public, anon, authenticated;
revoke execute on function public.can_manage_agreement(uuid) from public, anon;
revoke execute on function public.is_agreement_involved(uuid) from public, anon;
grant execute on function public.can_manage_agreement(uuid) to authenticated;
grant execute on function public.is_agreement_involved(uuid) to authenticated;

revoke all on table public.agreement_participants, public.agreement_notes from anon, authenticated;
grant select, insert, delete on table public.agreement_participants to authenticated;
grant select, insert, update, delete on table public.agreement_notes to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.agreement_participants enable row level security;
alter table public.agreement_notes enable row level security;

-- participants: every space member sees who is involved.
create policy "agreement_participants_select_members"
on public.agreement_participants for select to authenticated
using (public.is_space_member(space_id));

create policy "agreement_participants_insert_manager"
on public.agreement_participants for insert to authenticated
with check (public.can_manage_agreement(agreement_id));

create policy "agreement_participants_delete_manager_or_self"
on public.agreement_participants for delete to authenticated
using (user_id = (select auth.uid()) or public.can_manage_agreement(agreement_id));

-- notes
create policy "agreement_notes_select_involved"
on public.agreement_notes for select to authenticated
using (
  public.is_agreement_involved(agreement_id)
  and (not is_private or author_id = (select auth.uid()))
);

create policy "agreement_notes_insert_involved"
on public.agreement_notes for insert to authenticated
with check (
  author_id = (select auth.uid())
  and public.is_agreement_involved(agreement_id)
);

create policy "agreement_notes_update_author"
on public.agreement_notes for update to authenticated
using (author_id = (select auth.uid()) and public.is_agreement_involved(agreement_id))
with check (author_id = (select auth.uid()));

create policy "agreement_notes_delete_author_or_owner"
on public.agreement_notes for delete to authenticated
using (
  author_id = (select auth.uid())
  or (not is_private and public.is_space_owner(space_id))
);
