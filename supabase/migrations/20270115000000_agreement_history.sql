-- ---------------------------------------------------------------------------
-- Agreement history and status (confirmations)
--
-- History: every change to an agreement is stored as an event, written only
-- by triggers and security definer functions (clients read, never write):
--   * content: created, edited, negotiated (an accepted proposal), restored
--     (back to an earlier version), with the text before and after;
--   * visibility changes; people joining or leaving; external people added
--     or removed; links added or removed; value tags added or removed;
--   * confirmations and the moment everyone has confirmed ("accepted").
-- Notes are not part of it: they have their own thread (and can be private).
-- Whoever can see the agreement can read its history.
--
-- Status (derived in the app, not stored):
--   * Proposed: some party (author + people involved) has not confirmed the
--     current text yet.
--   * Accepted: every party confirmed it.
--   * In review: there is an open change proposal (negotiation).
-- The author confirms by writing it. Any change of title, details or
-- category clears the confirmations (an accepted proposal counts as
-- confirmed by everyone who accepted it). Principles are not confirmed.
--
-- Existing agreements start as accepted by the people in them today, with an
-- "initial" event; earlier accepted proposals are copied into the history.
-- ---------------------------------------------------------------------------

begin;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.agreement_confirmations (
  agreement_id uuid not null references public.agreements (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (agreement_id, user_id)
);

create index agreement_confirmations_user_idx on public.agreement_confirmations (user_id);

comment on table public.agreement_confirmations is
  'Who confirmed the current text of an agreement. Cleared when the text changes.';

create table public.agreement_history (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.agreements (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in (
    'initial', 'created', 'edited', 'negotiated', 'restored',
    'visibility',
    'participant_added', 'participant_removed',
    'external_added', 'external_removed',
    'link_added', 'link_removed',
    'value_added', 'value_removed',
    'confirmed', 'accepted'
  )),
  -- Content events: the version after the change, and the one before.
  title text,
  description text,
  category text,
  old_title text,
  old_description text,
  old_category text,
  -- Visibility events: the new visibility.
  visibility text,
  -- Participant events: who joined or left.
  subject_id uuid references public.profiles (id) on delete set null,
  -- External person name or custom value label at the time.
  label text check (char_length(label) <= 200),
  -- External person events: deleting that person deletes these events (and the name with them).
  external_id uuid references public.external_people (id) on delete cascade,
  -- Catalog value key (value events).
  value_key text,
  -- Link events: the other agreement and the link kind.
  related_agreement_id uuid references public.agreements (id) on delete set null,
  link_kind text,
  -- Negotiated: the accepted proposal. Restored: the version brought back.
  request_id uuid references public.negotiation_requests (id) on delete set null,
  restored_from uuid references public.agreement_history (id) on delete set null,
  created_at timestamptz not null default now(),
  -- Order of events written in the same transaction (same created_at).
  seq bigint generated always as identity
);

create index agreement_history_agreement_idx on public.agreement_history (agreement_id, seq desc);
create index agreement_history_actor_idx on public.agreement_history (actor_id);
create index agreement_history_subject_idx on public.agreement_history (subject_id);
create index agreement_history_related_idx on public.agreement_history (related_agreement_id);
create index agreement_history_request_idx on public.agreement_history (request_id);
create index agreement_history_restored_idx on public.agreement_history (restored_from);
create index agreement_history_external_idx on public.agreement_history (external_id);

comment on table public.agreement_history is
  'Every change to an agreement (content, people, links, values, confirmations). Written by triggers only.';

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- True when every party (author + people involved) confirmed the current text.
create or replace function public.agreement_all_confirmed(p_agreement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.agreement_parties(p_agreement_id) x
    where not exists (
      select 1 from public.agreement_confirmations c
      where c.agreement_id = p_agreement_id and c.user_id = x
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- Triggers: agreements
-- ---------------------------------------------------------------------------

create or replace function public.agreement_history_on_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.agreement_history (agreement_id, actor_id, kind, title, description, category, visibility)
  values (new.id, coalesce(auth.uid(), new.author_id), 'created', new.title, new.description, new.category, new.visibility);
  -- Writing it is confirming it.
  insert into public.agreement_confirmations (agreement_id, user_id)
  values (new.id, new.author_id)
  on conflict do nothing;
  return new;
end;
$$;

create trigger agreements_history_insert
after insert on public.agreements
for each row execute function public.agreement_history_on_insert();

create or replace function public.agreement_history_on_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request uuid;
  v_proposer uuid;
  v_restored uuid := nullif(current_setting('polyagreement.restore_from', true), '')::uuid;
begin
  if new.title is distinct from old.title
     or new.description is distinct from old.description
     or new.category is distinct from old.category then
    -- An accepted proposal is applied in the same transaction that closes it.
    select r.id, r.proposer_id into v_request, v_proposer
    from public.negotiation_requests r
    where r.agreement_id = new.id and r.status = 'accepted' and r.resolved_at = now()
    limit 1;

    insert into public.agreement_history (
      agreement_id, actor_id, kind,
      title, description, category, old_title, old_description, old_category,
      request_id, restored_from
    ) values (
      new.id,
      coalesce(v_proposer, auth.uid()),
      case when v_request is not null then 'negotiated' when v_restored is not null then 'restored' else 'edited' end,
      new.title, new.description, new.category, old.title, old.description, old.category,
      v_request, v_restored
    );

    -- The new text has to be confirmed again.
    delete from public.agreement_confirmations where agreement_id = new.id;
    if v_request is not null then
      insert into public.agreement_confirmations (agreement_id, user_id)
      select new.id, v.user_id
      from public.negotiation_votes v
      where v.request_id = v_request
        and v.decision = 'accept'
        and v.user_id in (select x from public.agreement_parties(new.id) x)
      on conflict do nothing;
    else
      insert into public.agreement_confirmations (agreement_id, user_id)
      values (new.id, new.author_id)
      on conflict do nothing;
    end if;
  end if;

  if new.visibility is distinct from old.visibility then
    insert into public.agreement_history (agreement_id, actor_id, kind, visibility)
    values (new.id, auth.uid(), 'visibility', new.visibility);
  end if;
  return new;
end;
$$;

create trigger agreements_history_update
after update on public.agreements
for each row execute function public.agreement_history_on_update();

-- ---------------------------------------------------------------------------
-- Triggers: people, external people, links, values
-- ---------------------------------------------------------------------------

create or replace function public.agreement_history_on_participant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.agreement_history (agreement_id, actor_id, kind, subject_id)
    values (new.agreement_id, auth.uid(), 'participant_added', new.user_id);
    return new;
  end if;

  -- Deleting the agreement (or its space) also removes its people.
  if not exists (select 1 from public.agreements a where a.id = old.agreement_id) then
    return old;
  end if;
  insert into public.agreement_history (agreement_id, actor_id, kind, subject_id)
  values (old.agreement_id, auth.uid(), 'participant_removed', old.user_id);
  delete from public.agreement_confirmations
  where agreement_id = old.agreement_id and user_id = old.user_id;
  -- If they were the only one missing, the agreement is now accepted.
  if not found and public.agreement_all_confirmed(old.agreement_id)
     and (select count(*) from public.agreement_parties(old.agreement_id)) > 1 then
    insert into public.agreement_history (agreement_id, actor_id, kind)
    values (old.agreement_id, auth.uid(), 'accepted');
  end if;
  return old;
end;
$$;

create trigger agreement_participants_history
after insert or delete on public.agreement_participants
for each row execute function public.agreement_history_on_participant();

create or replace function public.agreement_history_on_external()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if tg_op = 'INSERT' then
    select e.name into v_name from public.external_people e where e.id = new.external_id;
    insert into public.agreement_history (agreement_id, actor_id, kind, label, external_id)
    values (new.agreement_id, auth.uid(), 'external_added', v_name, new.external_id);
    return new;
  end if;

  select e.name into v_name from public.external_people e where e.id = old.external_id;
  -- Skip when the agreement or the external person itself is being deleted.
  if v_name is null or not exists (select 1 from public.agreements a where a.id = old.agreement_id) then
    return old;
  end if;
  insert into public.agreement_history (agreement_id, actor_id, kind, label, external_id)
  values (old.agreement_id, auth.uid(), 'external_removed', v_name, old.external_id);
  return old;
end;
$$;

create trigger agreement_external_people_history
after insert or delete on public.agreement_external_people
for each row execute function public.agreement_history_on_external();

create or replace function public.agreement_history_on_link()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_link public.agreement_links;
  v_kind text;
  v_side uuid;
  v_other uuid;
begin
  if tg_op = 'INSERT' then
    v_link := new;
    v_kind := 'link_added';
  else
    v_link := old;
    v_kind := 'link_removed';
  end if;

  foreach v_side in array array[v_link.from_id, v_link.to_id] loop
    v_other := case when v_side = v_link.from_id then v_link.to_id else v_link.from_id end;
    if exists (select 1 from public.agreements a where a.id = v_side) then
      insert into public.agreement_history (agreement_id, actor_id, kind, related_agreement_id, link_kind)
      values (
        v_side,
        auth.uid(),
        v_kind,
        -- The other agreement may be the one being deleted.
        case when exists (select 1 from public.agreements a where a.id = v_other) then v_other end,
        v_link.kind
      );
    end if;
  end loop;
  return null;
end;
$$;

create trigger agreement_links_history
after insert or delete on public.agreement_links
for each row execute function public.agreement_history_on_link();

create or replace function public.agreement_history_on_value()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tag public.agreement_value_tags;
  v_label text;
begin
  if tg_op = 'INSERT' then
    v_tag := new;
  else
    v_tag := old;
    if not exists (select 1 from public.agreements a where a.id = old.agreement_id) then
      return old;
    end if;
  end if;

  if v_tag.custom_tag_id is not null then
    select t.label into v_label from public.space_value_tags t where t.id = v_tag.custom_tag_id;
    -- The custom tag itself is being deleted from the space.
    if v_label is null then
      return null;
    end if;
  end if;

  insert into public.agreement_history (agreement_id, actor_id, kind, label, value_key)
  values (
    v_tag.agreement_id,
    auth.uid(),
    case when tg_op = 'INSERT' then 'value_added' else 'value_removed' end,
    v_label,
    v_tag.catalog_key
  );
  return null;
end;
$$;

create trigger agreement_value_tags_history
after insert or delete on public.agreement_value_tags
for each row execute function public.agreement_history_on_value();

-- ---------------------------------------------------------------------------
-- RPC
-- ---------------------------------------------------------------------------

-- "I agree": a party confirms the current text. Returns true when, after
-- this, everyone has confirmed (then the others get a notice).
create or replace function public.confirm_agreement(p_agreement_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_agreement public.agreements;
  v_party uuid;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into v_agreement from public.agreements a where a.id = p_agreement_id;
  if v_agreement.id is null or not public.can_see_agreement(v_agreement.id) then
    raise exception 'agreement not found' using errcode = 'P0002';
  end if;
  if v_agreement.category = 'base' then
    raise exception 'principles are not confirmed' using errcode = '22023';
  end if;
  if not exists (select 1 from public.agreement_parties(v_agreement.id) x where x = v_user) then
    raise exception 'only the people in the agreement confirm it' using errcode = '42501';
  end if;

  insert into public.agreement_confirmations (agreement_id, user_id)
  values (v_agreement.id, v_user)
  on conflict do nothing;
  if not found then
    return public.agreement_all_confirmed(v_agreement.id);
  end if;

  insert into public.agreement_history (agreement_id, actor_id, kind)
  values (v_agreement.id, v_user, 'confirmed');

  if not public.agreement_all_confirmed(v_agreement.id) then
    return false;
  end if;

  insert into public.agreement_history (agreement_id, actor_id, kind)
  values (v_agreement.id, v_user, 'accepted');
  for v_party in select x from public.agreement_parties(v_agreement.id) x where x <> v_user loop
    if public.user_can_see_agreement(v_party, v_agreement.id) then
      perform public.notify(v_party, 'agreement_accepted', v_agreement.space_id, v_agreement.id, v_user);
    end if;
  end loop;
  return true;
end;
$$;

-- Back to an earlier version: only the author, only title and details (the
-- category stays). Counts as a new change, so it is confirmed again.
create or replace function public.restore_agreement_version(p_history_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_version public.agreement_history;
  v_agreement public.agreements;
begin
  select * into v_version from public.agreement_history h where h.id = p_history_id;
  if v_version.id is null
     or v_version.title is null
     or v_version.kind not in ('initial', 'created', 'edited', 'negotiated', 'restored') then
    raise exception 'version not found' using errcode = 'P0002';
  end if;

  select * into v_agreement from public.agreements a where a.id = v_version.agreement_id for update;
  if v_agreement.id is null or v_agreement.author_id is distinct from auth.uid() then
    raise exception 'only the author can restore a version' using errcode = '42501';
  end if;
  if v_agreement.title = v_version.title
     and v_agreement.description is not distinct from v_version.description then
    raise exception 'already the current version' using errcode = '22023';
  end if;

  perform set_config('polyagreement.restore_from', v_version.id::text, true);
  update public.agreements
  set title = v_version.title, description = v_version.description
  where id = v_agreement.id;
  perform set_config('polyagreement.restore_from', '', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- Notifications: everyone confirmed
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
  'agreement_accepted'
));

-- ---------------------------------------------------------------------------
-- Existing agreements
-- ---------------------------------------------------------------------------

-- Accepted proposals from before, with their own dates.
insert into public.agreement_history (
  agreement_id, actor_id, kind, title, description, old_title, old_description, request_id, created_at
)
select l.agreement_id, l.proposer_id, 'negotiated', l.new_title, l.new_description, l.old_title, l.old_description,
       l.request_id, l.created_at
from public.negotiation_log l;

-- Where the history starts: the current text, accepted by the people in it.
insert into public.agreement_history (agreement_id, kind, title, description, category, visibility)
select a.id, 'initial', a.title, a.description, a.category, a.visibility
from public.agreements a;

insert into public.agreement_confirmations (agreement_id, user_id)
select a.id, a.author_id from public.agreements a
union
select p.agreement_id, p.user_id from public.agreement_participants p
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Privileges and row level security
-- ---------------------------------------------------------------------------

alter table public.agreement_confirmations enable row level security;
alter table public.agreement_history enable row level security;

revoke all on table public.agreement_confirmations from anon, authenticated;
revoke all on table public.agreement_history from anon, authenticated;
grant select on table public.agreement_confirmations to authenticated;
grant select on table public.agreement_history to authenticated;

create policy "agreement_confirmations_select_visible"
on public.agreement_confirmations for select to authenticated
using (public.can_see_agreement(agreement_id));

create policy "agreement_history_select_visible"
on public.agreement_history for select to authenticated
using (public.can_see_agreement(agreement_id));

revoke execute on function public.agreement_all_confirmed(uuid) from public, anon, authenticated;
revoke execute on function public.agreement_history_on_insert() from public, anon, authenticated;
revoke execute on function public.agreement_history_on_update() from public, anon, authenticated;
revoke execute on function public.agreement_history_on_participant() from public, anon, authenticated;
revoke execute on function public.agreement_history_on_external() from public, anon, authenticated;
revoke execute on function public.agreement_history_on_link() from public, anon, authenticated;
revoke execute on function public.agreement_history_on_value() from public, anon, authenticated;
revoke execute on function public.confirm_agreement(uuid) from public, anon;
revoke execute on function public.restore_agreement_version(uuid) from public, anon;
grant execute on function public.confirm_agreement(uuid) to authenticated;
grant execute on function public.restore_agreement_version(uuid) to authenticated;

commit;
