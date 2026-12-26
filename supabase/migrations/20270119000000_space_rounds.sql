-- Guided review of a space ("Repaso de acuerdos"): shared rounds.
--
-- * Any member starts a round (one open round per space); the other members
--   get a bell notice.
-- * Each person answers the agreements they are in (principles: every
--   member) with "works", "talk" or "obsolete" and an optional comment.
--   Answers carry the person's name; each one is visible only to whoever can
--   see that agreement.
-- * The round closes by itself when every member answered every agreement
--   they are in, or the person who started it (or the space owner) closes
--   it. Nothing else changes: the summary only offers shortcuts.
-- * The 5 latest closed rounds of a space are kept (pruned on close).
-- All writes go through the functions below; the tables are read-only to
-- the app.

begin;

create table public.space_rounds (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  started_by uuid references public.profiles (id) on delete set null,
  started_at timestamptz not null default now(),
  closed_at timestamptz,
  closed_by uuid references public.profiles (id) on delete set null,
  close_reason text check (close_reason in ('manual', 'complete')),
  check ((closed_at is null) = (close_reason is null))
);

create unique index space_rounds_one_open_idx on public.space_rounds (space_id) where closed_at is null;
create index space_rounds_space_idx on public.space_rounds (space_id, started_at desc);
create index space_rounds_started_by_idx on public.space_rounds (started_by);
create index space_rounds_closed_by_idx on public.space_rounds (closed_by);

create table public.round_answers (
  round_id uuid not null references public.space_rounds (id) on delete cascade,
  agreement_id uuid not null references public.agreements (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  answer text not null check (answer in ('works', 'talk', 'obsolete')),
  comment text check (comment is null or char_length(comment) between 1 and 300),
  answered_at timestamptz not null default now(),
  primary key (round_id, agreement_id, user_id)
);

create index round_answers_agreement_idx on public.round_answers (agreement_id);
create index round_answers_user_idx on public.round_answers (user_id);

-- ---------------------------------------------------------------------------
-- Helpers (internal)
-- ---------------------------------------------------------------------------

-- Who answers an agreement in a round: every current member for principles,
-- otherwise its author and the people involved who are still members.
create or replace function public.round_is_party(p_agreement_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.agreements a
    join public.space_members m on m.space_id = a.space_id and m.user_id = p_user_id
    where a.id = p_agreement_id
      and (
        a.category = 'base'
        or a.author_id = p_user_id
        or exists (
          select 1 from public.agreement_participants p
          where p.agreement_id = a.id and p.user_id = p_user_id
        )
      )
  );
$$;

-- True when every member answered every agreement of the space they are in.
create or replace function public.round_complete(p_round_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1
    from public.space_rounds r
    join public.space_members m on m.space_id = r.space_id
    join public.agreements a on a.space_id = r.space_id
    where r.id = p_round_id
      and (
        a.category = 'base'
        or a.author_id = m.user_id
        or exists (
          select 1 from public.agreement_participants p
          where p.agreement_id = a.id and p.user_id = m.user_id
        )
      )
      and not exists (
        select 1 from public.round_answers x
        where x.round_id = r.id and x.agreement_id = a.id and x.user_id = m.user_id
      )
  );
$$;

-- Bell notice to every member of the space but the actor.
create or replace function public.notify_round(p_space_id uuid, p_type text, p_actor uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member uuid;
begin
  for v_member in select m.user_id from public.space_members m where m.space_id = p_space_id loop
    perform public.notify(v_member, p_type, p_space_id, null, p_actor, null);
  end loop;
end;
$$;

-- Keeps only the 5 latest closed rounds of a space.
create or replace function public.prune_space_rounds(p_space_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.space_rounds r
  where r.space_id = p_space_id
    and r.closed_at is not null
    and r.id not in (
      select k.id from public.space_rounds k
      where k.space_id = p_space_id and k.closed_at is not null
      order by k.closed_at desc, k.started_at desc
      limit 5
    );
$$;

-- ---------------------------------------------------------------------------
-- Actions (RPC)
-- ---------------------------------------------------------------------------

-- Starts a round. Raises:
--   42501 'not a member'
--   P0001 'round_empty' → the space has no agreements
--   P0001 'round_open'  → there is already an open round
create or replace function public.start_space_round(p_space_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_round uuid;
begin
  if v_user is null or not exists (
    select 1 from public.space_members m where m.space_id = p_space_id and m.user_id = v_user
  ) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  if not exists (select 1 from public.agreements a where a.space_id = p_space_id) then
    raise exception 'round_empty';
  end if;
  if exists (select 1 from public.space_rounds r where r.space_id = p_space_id and r.closed_at is null) then
    raise exception 'round_open';
  end if;

  begin
    insert into public.space_rounds (space_id, started_by) values (p_space_id, v_user) returning id into v_round;
  exception when unique_violation then
    raise exception 'round_open';
  end;

  perform public.notify_round(p_space_id, 'round_started', v_user);
  return v_round;
end;
$$;

-- Saves (or changes) the signed-in person's answer. Returns true when it
-- completed the round, which then closes. Raises:
--   42501 → not in that agreement
--   22023 → invalid answer or comment
--   P0002 → round or agreement not found
--   P0001 'round_closed'
create or replace function public.answer_space_round(
  p_round_id uuid,
  p_agreement_id uuid,
  p_answer text,
  p_comment text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_space uuid;
  v_closed timestamptz;
  v_comment text := nullif(btrim(coalesce(p_comment, '')), '');
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_answer is null or p_answer not in ('works', 'talk', 'obsolete') or char_length(v_comment) > 300 then
    raise exception 'invalid answer' using errcode = '22023';
  end if;

  -- Lock the round so two last answers cannot both miss the completion.
  select r.space_id, r.closed_at into v_space, v_closed
  from public.space_rounds r
  where r.id = p_round_id
  for update;
  if v_space is null or not exists (
    select 1 from public.space_members m where m.space_id = v_space and m.user_id = v_user
  ) then
    raise exception 'round not found' using errcode = 'P0002';
  end if;
  if v_closed is not null then
    raise exception 'round_closed';
  end if;
  if not exists (select 1 from public.agreements a where a.id = p_agreement_id and a.space_id = v_space) then
    raise exception 'agreement not found' using errcode = 'P0002';
  end if;
  if not public.round_is_party(p_agreement_id, v_user) then
    raise exception 'not in this agreement' using errcode = '42501';
  end if;

  insert into public.round_answers (round_id, agreement_id, user_id, answer, comment)
  values (p_round_id, p_agreement_id, v_user, p_answer, v_comment)
  on conflict (round_id, agreement_id, user_id)
  do update set answer = excluded.answer, comment = excluded.comment, answered_at = now();

  if public.round_complete(p_round_id) then
    update public.space_rounds
    set closed_at = now(), close_reason = 'complete'
    where id = p_round_id;
    perform public.prune_space_rounds(v_space);
    -- Everyone answered: tell the others the summary is ready.
    perform public.notify_round(v_space, 'round_closed', v_user);
    return true;
  end if;
  return false;
end;
$$;

-- Closes an open round. Only the person who started it or the space owner.
--   42501 → not allowed
--   P0002 → not found or already closed
create or replace function public.close_space_round(p_round_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_space uuid;
  v_starter uuid;
begin
  select r.space_id, r.started_by into v_space, v_starter
  from public.space_rounds r
  where r.id = p_round_id and r.closed_at is null
  for update;
  if v_space is null or v_user is null or not exists (
    select 1 from public.space_members m where m.space_id = v_space and m.user_id = v_user
  ) then
    raise exception 'round not found' using errcode = 'P0002';
  end if;
  if v_starter is distinct from v_user and not exists (
    select 1 from public.spaces s where s.id = v_space and s.owner_id = v_user
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  update public.space_rounds
  set closed_at = now(), closed_by = v_user, close_reason = 'manual'
  where id = p_round_id;
  perform public.prune_space_rounds(v_space);
  perform public.notify_round(v_space, 'round_closed', v_user);
end;
$$;

-- ---------------------------------------------------------------------------
-- Notifications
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
  'round_started', 'round_closed'
));

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------

revoke execute on function public.round_is_party(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.round_complete(uuid) from public, anon, authenticated;
revoke execute on function public.notify_round(uuid, text, uuid) from public, anon, authenticated;
revoke execute on function public.prune_space_rounds(uuid) from public, anon, authenticated;
revoke execute on function public.start_space_round(uuid) from public, anon;
revoke execute on function public.answer_space_round(uuid, uuid, text, text) from public, anon;
revoke execute on function public.close_space_round(uuid) from public, anon;
grant execute on function public.start_space_round(uuid) to authenticated;
grant execute on function public.answer_space_round(uuid, uuid, text, text) to authenticated;
grant execute on function public.close_space_round(uuid) to authenticated;

alter table public.space_rounds enable row level security;
alter table public.round_answers enable row level security;

revoke all on table public.space_rounds from anon, authenticated;
revoke all on table public.round_answers from anon, authenticated;
grant select on table public.space_rounds to authenticated;
grant select on table public.round_answers to authenticated;

create policy "space_rounds_select_members"
on public.space_rounds for select to authenticated
using (public.is_space_member(space_id));

-- Each answer only for whoever can see that agreement.
create policy "round_answers_select_visible"
on public.round_answers for select to authenticated
using (public.can_see_agreement(agreement_id));

commit;
