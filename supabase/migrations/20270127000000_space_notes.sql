-- Space notes: a short text anyone in the space can write, with the same
-- visibility as agreements ("space": everyone in the space; "involved": the
-- author and the people they add). Notes can be pinned, have a pastel
-- colour, hold checklists ("[ ]" / "[x]" at the start of a line), get
-- replies and be linked to agreements.
--
-- Rules:
--   * The author edits the note (text, visibility, colour, pinned), adds or
--     removes people and links agreements. The author deletes it; the space
--     owner can also delete notes visible to the whole space.
--   * Anyone who can see the note can tick its checklist items, through
--     toggle_space_note_item(), which only changes that one item.
--   * Anyone who can see the note can reply; each reply is deleted by its
--     author.
--   * Only agreements of the same space that the linker can see are linked;
--     readers only see the titles of agreements they can see themselves.
--   * People added get a notice ("X added you to a note"); nobody else does.
--
-- Deleting an account deletes the notes and replies that person wrote
-- (cascade), as with agreements. Leaving a space removes that person from
-- the notes of the space they were added to. Notes are never sent to the AI.

begin;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.space_notes (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null constraint space_notes_body_check check (btrim(body) <> '' and char_length(body) <= 4000),
  visibility text not null default 'space' constraint space_notes_visibility_check check (visibility in ('space', 'involved')),
  color text not null default 'yellow'
    constraint space_notes_color_check check (color in ('yellow', 'pink', 'blue', 'green', 'violet', 'orange')),
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  -- Set when the author changes the text or who sees it (not on ticks, pins or colour).
  edited_at timestamptz
);

create index space_notes_space_idx on public.space_notes (space_id, pinned desc, created_at desc);
create index space_notes_author_idx on public.space_notes (author_id);

create table public.space_note_participants (
  note_id uuid not null references public.space_notes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  added_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (note_id, user_id)
);

create index space_note_participants_user_idx on public.space_note_participants (user_id);

create table public.space_note_replies (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.space_notes (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null constraint space_note_replies_body_check check (btrim(body) <> '' and char_length(body) <= 1000),
  created_at timestamptz not null default now()
);

create index space_note_replies_note_idx on public.space_note_replies (note_id, created_at);
create index space_note_replies_author_idx on public.space_note_replies (author_id);

create table public.space_note_agreements (
  note_id uuid not null references public.space_notes (id) on delete cascade,
  agreement_id uuid not null references public.agreements (id) on delete cascade,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (note_id, agreement_id)
);

create index space_note_agreements_agreement_idx on public.space_note_agreements (agreement_id);

-- ---------------------------------------------------------------------------
-- Helpers (used by the policies; security definer so they don't recurse)
-- ---------------------------------------------------------------------------

create or replace function public.can_see_space_note(p_note_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.space_notes n
    join public.space_members m on m.space_id = n.space_id and m.user_id = (select auth.uid())
    where n.id = p_note_id
      and (
        n.visibility = 'space'
        or n.author_id = (select auth.uid())
        or exists (
          select 1 from public.space_note_participants p
          where p.note_id = n.id and p.user_id = (select auth.uid())
        )
      )
  );
$$;

create or replace function public.is_space_note_participant(p_note_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.space_note_participants p
    where p.note_id = p_note_id and p.user_id = (select auth.uid())
  );
$$;

-- The author, still in the space.
create or replace function public.is_space_note_author(p_note_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.space_notes n
    join public.space_members m on m.space_id = n.space_id and m.user_id = n.author_id
    where n.id = p_note_id and n.author_id = (select auth.uid())
  );
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- At most 300 notes per space.
create or replace function public.guard_space_note_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.spaces s where s.id = new.space_id for update;
  if (select count(*) from public.space_notes n where n.space_id = new.space_id) >= 300 then
    raise exception 'notes_full' using errcode = '54000';
  end if;
  new.edited_at := null;
  return new;
end;
$$;

create trigger space_notes_guard_insert
before insert on public.space_notes
for each row execute function public.guard_space_note_insert();

-- Space and author never change; edited_at follows real edits only.
create or replace function public.guard_space_note_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.space_id <> old.space_id or new.author_id <> old.author_id or new.created_at <> old.created_at then
    raise exception 'space_id, author_id and created_at are immutable';
  end if;
  if coalesce(current_setting('polyagreement.note_toggle', true), '') = 'on' then
    new.edited_at := old.edited_at;
  elsif new.body is distinct from old.body or new.visibility is distinct from old.visibility then
    new.edited_at := now();
  else
    new.edited_at := old.edited_at;
  end if;
  return new;
end;
$$;

create trigger space_notes_guard_update
before update on public.space_notes
for each row execute function public.guard_space_note_update();

-- People added: members of the note's space other than the author.
create or replace function public.guard_space_note_participant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note public.space_notes;
begin
  select * into v_note from public.space_notes n where n.id = new.note_id;
  if v_note.id is null then
    raise exception 'note not found' using errcode = 'P0002';
  end if;
  if new.user_id = v_note.author_id then
    raise exception 'the author is already in the note' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.space_members m where m.space_id = v_note.space_id and m.user_id = new.user_id
  ) then
    raise exception 'not a member of the space' using errcode = '23503';
  end if;
  return new;
end;
$$;

create trigger space_note_participants_guard
before insert on public.space_note_participants
for each row execute function public.guard_space_note_participant();

-- "X added you to a note": only the person added. The note id goes in detail.
create or replace function public.notify_space_note_participant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note public.space_notes;
begin
  select * into v_note from public.space_notes n where n.id = new.note_id;
  perform public.notify(
    new.user_id, 'note_shared', v_note.space_id, null,
    coalesce(new.added_by, v_note.author_id), new.note_id::text
  );
  return new;
end;
$$;

create trigger space_note_participants_notify
after insert on public.space_note_participants
for each row execute function public.notify_space_note_participant();

-- At most 200 replies per note.
create or replace function public.guard_space_note_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.space_notes n where n.id = new.note_id for update;
  if (select count(*) from public.space_note_replies r where r.note_id = new.note_id) >= 200 then
    raise exception 'replies_full' using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger space_note_replies_guard
before insert on public.space_note_replies
for each row execute function public.guard_space_note_reply();

-- Linked agreements: same space, visible to whoever links, at most 20 per note.
create or replace function public.guard_space_note_agreement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note public.space_notes;
begin
  select * into v_note from public.space_notes n where n.id = new.note_id for update;
  if v_note.id is null then
    raise exception 'note not found' using errcode = 'P0002';
  end if;
  if not exists (
    select 1 from public.agreements a where a.id = new.agreement_id and a.space_id = v_note.space_id
  ) then
    raise exception 'agreement of another space' using errcode = '22023';
  end if;
  if not public.user_can_see_agreement((select auth.uid()), new.agreement_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if (select count(*) from public.space_note_agreements l where l.note_id = new.note_id) >= 20 then
    raise exception 'links_full' using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger space_note_agreements_guard
before insert on public.space_note_agreements
for each row execute function public.guard_space_note_agreement();

-- Leaving a space removes that person from its notes.
create or replace function public.clear_space_note_people()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.space_note_participants p
  using public.space_notes n
  where p.note_id = n.id and n.space_id = old.space_id and p.user_id = old.user_id;
  return old;
end;
$$;

create trigger space_members_clear_note_people
after delete on public.space_members
for each row execute function public.clear_space_note_people();

-- ---------------------------------------------------------------------------
-- Checklist: tick or untick one item (anyone who can see the note)
-- ---------------------------------------------------------------------------

-- p_line counts from 1; p_text is the item text as the person saw it, so a
-- note edited in between is refused ("note_changed") instead of ticking
-- another line.
create or replace function public.toggle_space_note_item(p_note_id uuid, p_line integer, p_text text, p_checked boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_body text;
  v_lines text[];
  v_match text[];
begin
  if not public.can_see_space_note(p_note_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select n.body into v_body from public.space_notes n where n.id = p_note_id for update;
  v_lines := string_to_array(v_body, E'\n');
  if p_line is null or p_line < 1 or p_line > coalesce(array_length(v_lines, 1), 0) then
    raise exception 'note_changed' using errcode = 'P0001';
  end if;

  v_match := regexp_match(v_lines[p_line], '^(\s*(?:[-*]\s+)?)\[( |x|X)\](.*)$');
  if v_match is null or btrim(v_match[3], E' \t\r') <> btrim(coalesce(p_text, ''), E' \t\r') then
    raise exception 'note_changed' using errcode = 'P0001';
  end if;

  v_lines[p_line] := v_match[1] || case when p_checked then '[x]' else '[ ]' end || v_match[3];

  perform set_config('polyagreement.note_toggle', 'on', true);
  update public.space_notes set body = array_to_string(v_lines, E'\n') where id = p_note_id;
  perform set_config('polyagreement.note_toggle', '', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- Notice type
-- ---------------------------------------------------------------------------

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type in (
  'space_added', 'agreement_added', 'base_added', 'note_added',
  'negotiation_requested', 'negotiation_accepted', 'negotiation_rejected',
  'reminder', 'bond_updated', 'agreement_linked',
  'participant_added', 'participant_left', 'participant_removed',
  'agreement_updated', 'agreement_deleted', 'note_deleted',
  'externals_changed', 'values_changed', 'negotiation_withdrawn',
  'invitation_accepted', 'invitation_declined',
  'agreement_accepted', 'space_transferred',
  'review_set', 'review_cleared', 'review_due',
  'round_started', 'round_closed',
  'safe_word_added',
  'note_shared'
));

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.space_notes enable row level security;
alter table public.space_note_participants enable row level security;
alter table public.space_note_replies enable row level security;
alter table public.space_note_agreements enable row level security;

create policy "space_notes_select_visible"
on public.space_notes for select to authenticated
using (
  public.is_space_member(space_id)
  and (visibility = 'space' or author_id = (select auth.uid()) or public.is_space_note_participant(id))
);

create policy "space_notes_insert_members"
on public.space_notes for insert to authenticated
with check (author_id = (select auth.uid()) and public.is_space_member(space_id));

create policy "space_notes_update_author"
on public.space_notes for update to authenticated
using (author_id = (select auth.uid()) and public.is_space_member(space_id))
with check (author_id = (select auth.uid()) and public.is_space_member(space_id));

create policy "space_notes_delete_author_or_owner"
on public.space_notes for delete to authenticated
using (author_id = (select auth.uid()) or (visibility = 'space' and public.is_space_owner(space_id)));

create policy "space_note_participants_select_visible"
on public.space_note_participants for select to authenticated
using (public.can_see_space_note(note_id));

create policy "space_note_participants_insert_author"
on public.space_note_participants for insert to authenticated
with check (public.is_space_note_author(note_id));

create policy "space_note_participants_delete_author_or_self"
on public.space_note_participants for delete to authenticated
using (user_id = (select auth.uid()) or public.is_space_note_author(note_id));

create policy "space_note_replies_select_visible"
on public.space_note_replies for select to authenticated
using (public.can_see_space_note(note_id));

create policy "space_note_replies_insert_visible"
on public.space_note_replies for insert to authenticated
with check (author_id = (select auth.uid()) and public.can_see_space_note(note_id));

create policy "space_note_replies_delete_author"
on public.space_note_replies for delete to authenticated
using (author_id = (select auth.uid()));

create policy "space_note_agreements_select_visible"
on public.space_note_agreements for select to authenticated
using (public.can_see_space_note(note_id));

create policy "space_note_agreements_insert_author"
on public.space_note_agreements for insert to authenticated
with check (public.is_space_note_author(note_id));

create policy "space_note_agreements_delete_author"
on public.space_note_agreements for delete to authenticated
using (public.is_space_note_author(note_id));

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke all on table public.space_notes, public.space_note_participants, public.space_note_replies,
  public.space_note_agreements from anon, authenticated;
grant select, delete on table public.space_notes, public.space_note_participants, public.space_note_replies,
  public.space_note_agreements to authenticated;
grant insert (space_id, body, visibility, color, pinned) on table public.space_notes to authenticated;
grant update (body, visibility, color, pinned) on table public.space_notes to authenticated;
grant insert (note_id, user_id) on table public.space_note_participants to authenticated;
grant insert (note_id, body) on table public.space_note_replies to authenticated;
grant insert (note_id, agreement_id) on table public.space_note_agreements to authenticated;

revoke execute on function public.can_see_space_note(uuid) from public, anon;
revoke execute on function public.is_space_note_participant(uuid) from public, anon;
revoke execute on function public.is_space_note_author(uuid) from public, anon;
grant execute on function public.can_see_space_note(uuid) to authenticated;
grant execute on function public.is_space_note_participant(uuid) to authenticated;
grant execute on function public.is_space_note_author(uuid) to authenticated;

revoke execute on function public.toggle_space_note_item(uuid, integer, text, boolean) from public, anon;
grant execute on function public.toggle_space_note_item(uuid, integer, text, boolean) to authenticated;

revoke execute on function public.guard_space_note_insert() from public, anon, authenticated;
revoke execute on function public.guard_space_note_update() from public, anon, authenticated;
revoke execute on function public.guard_space_note_participant() from public, anon, authenticated;
revoke execute on function public.notify_space_note_participant() from public, anon, authenticated;
revoke execute on function public.guard_space_note_reply() from public, anon, authenticated;
revoke execute on function public.guard_space_note_agreement() from public, anon, authenticated;
revoke execute on function public.clear_space_note_people() from public, anon, authenticated;

commit;
