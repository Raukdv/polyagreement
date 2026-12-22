-- PolyAgreement: negotiation requests on negotiable agreements + "Negotiated" log.
-- Run in the Supabase SQL Editor after 20261223000000_notifications.sql.
--
-- Rules:
--   * Only agreements in the "negotiable" category can be negotiated.
--   * Parties = the agreement's author + its participants. Only parties
--     propose and vote; at least two parties are needed.
--   * One open request per agreement. While it is open the agreement's
--     title, details and category cannot be edited.
--   * The proposer accepts implicitly. When every party has accepted, the
--     agreement is updated and the change is stored in negotiation_log.
--   * One rejection closes the request; any party can then open a
--     counterproposal (parent_id points to the rejected request).
--   * The proposer can withdraw an open request. Requests do not expire.
--   * Everything is written by security definer functions (RPC); clients
--     only read. Requests and votes are visible to the parties; the log is
--     visible to the whole space (like the agreement itself).

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.negotiation_requests (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.agreements (id) on delete cascade,
  space_id uuid not null references public.spaces (id) on delete cascade,
  proposer_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.negotiation_requests (id) on delete set null,
  proposed_title text not null check (char_length(trim(proposed_title)) between 1 and 200),
  proposed_description text check (char_length(proposed_description) <= 4000),
  reason text check (char_length(reason) <= 1000),
  status text not null default 'open' check (status in ('open', 'accepted', 'rejected', 'withdrawn')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create unique index negotiation_requests_one_open_idx
  on public.negotiation_requests (agreement_id) where status = 'open';
create index negotiation_requests_agreement_idx on public.negotiation_requests (agreement_id, created_at desc);
create index negotiation_requests_space_idx on public.negotiation_requests (space_id);
create index negotiation_requests_proposer_idx on public.negotiation_requests (proposer_id);
create index negotiation_requests_parent_idx on public.negotiation_requests (parent_id);

create table public.negotiation_votes (
  request_id uuid not null references public.negotiation_requests (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  decision text not null check (decision in ('accept', 'reject')),
  comment text check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  primary key (request_id, user_id)
);

create index negotiation_votes_user_idx on public.negotiation_votes (user_id);

create table public.negotiation_log (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.agreements (id) on delete cascade,
  space_id uuid not null references public.spaces (id) on delete cascade,
  request_id uuid references public.negotiation_requests (id) on delete set null,
  proposer_id uuid references public.profiles (id) on delete set null,
  old_title text not null,
  old_description text,
  new_title text not null,
  new_description text,
  -- Everyone who accepted, proposer included.
  accepted_by uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create index negotiation_log_space_idx on public.negotiation_log (space_id, created_at desc);
create index negotiation_log_agreement_idx on public.negotiation_log (agreement_id);
create index negotiation_log_request_idx on public.negotiation_log (request_id);
create index negotiation_log_proposer_idx on public.negotiation_log (proposer_id);

-- ---------------------------------------------------------------------------
-- Notifications: new event types
-- ---------------------------------------------------------------------------

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (
  type in (
    'space_added', 'agreement_added', 'base_added', 'note_added',
    'negotiation_requested', 'negotiation_accepted', 'negotiation_rejected'
  )
);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Parties of an agreement: author + participants.
create or replace function public.agreement_parties(p_agreement_id uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select a.author_id from public.agreements a where a.id = p_agreement_id
  union
  select p.user_id from public.agreement_participants p where p.agreement_id = p_agreement_id;
$$;

-- Applies the request when every current party has accepted; withdraws it
-- when the proposer is no longer a party. Returns the request's status.
create or replace function public.settle_negotiation(p_request_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.negotiation_requests;
  a public.agreements;
  v_pending integer;
  v_accepted uuid[];
  v_user uuid;
begin
  select * into r from public.negotiation_requests where id = p_request_id for update;
  if r.id is null or r.status <> 'open' then
    return r.status;
  end if;

  select * into a from public.agreements where id = r.agreement_id for update;
  if a.id is null then
    return r.status;
  end if;

  if not exists (select 1 from public.agreement_parties(r.agreement_id) x where x = r.proposer_id) then
    update public.negotiation_requests
    set status = 'withdrawn', resolved_at = now()
    where id = r.id;
    return 'withdrawn';
  end if;

  select count(*) into v_pending
  from public.agreement_parties(r.agreement_id) x
  where not exists (
    select 1 from public.negotiation_votes v
    where v.request_id = r.id and v.user_id = x and v.decision = 'accept'
  );

  if v_pending > 0 then
    return 'open';
  end if;

  select coalesce(array_agg(v.user_id order by v.created_at), '{}')
  into v_accepted
  from public.negotiation_votes v
  where v.request_id = r.id and v.decision = 'accept';

  -- Close first so the edit guard lets the update through.
  update public.negotiation_requests
  set status = 'accepted', resolved_at = now()
  where id = r.id;

  update public.agreements
  set title = r.proposed_title, description = r.proposed_description
  where id = a.id;

  insert into public.negotiation_log (
    agreement_id, space_id, request_id, proposer_id,
    old_title, old_description, new_title, new_description, accepted_by
  ) values (
    a.id, a.space_id, r.id, r.proposer_id,
    a.title, a.description, r.proposed_title, r.proposed_description, v_accepted
  );

  for v_user in select x from public.agreement_parties(a.id) x loop
    perform public.notify(v_user, 'negotiation_accepted', a.space_id, a.id, auth.uid());
  end loop;

  return 'accepted';
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC
-- ---------------------------------------------------------------------------

create or replace function public.propose_negotiation(
  p_agreement_id uuid,
  p_title text,
  p_description text,
  p_reason text,
  p_parent_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  a public.agreements;
  v_parties integer;
  v_id uuid;
  v_user uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select * into a from public.agreements where id = p_agreement_id for update;
  if a.id is null then
    raise exception 'agreement not found' using errcode = 'P0002';
  end if;
  if a.category <> 'negotiable' then
    raise exception 'only negotiable agreements can be negotiated' using errcode = '22023';
  end if;
  if not exists (select 1 from public.agreement_parties(a.id) x where x = v_uid) then
    raise exception 'only the parties of the agreement can negotiate it' using errcode = '42501';
  end if;

  select count(*) into v_parties from public.agreement_parties(a.id);
  if v_parties < 2 then
    raise exception 'a negotiation needs at least two parties' using errcode = '22023';
  end if;

  p_title := trim(p_title);
  p_description := nullif(trim(coalesce(p_description, '')), '');
  p_reason := nullif(trim(coalesce(p_reason, '')), '');

  if p_title = a.title and p_description is not distinct from a.description then
    raise exception 'the proposal does not change the agreement' using errcode = '22023';
  end if;

  if p_parent_id is not null and not exists (
    select 1 from public.negotiation_requests pr
    where pr.id = p_parent_id and pr.agreement_id = a.id and pr.status = 'rejected'
  ) then
    p_parent_id := null;
  end if;

  -- The partial unique index rejects a second open request (23505).
  insert into public.negotiation_requests (
    agreement_id, space_id, proposer_id, parent_id,
    proposed_title, proposed_description, reason
  ) values (
    a.id, a.space_id, v_uid, p_parent_id, p_title, p_description, p_reason
  )
  returning id into v_id;

  insert into public.negotiation_votes (request_id, user_id, decision)
  values (v_id, v_uid, 'accept');

  for v_user in select x from public.agreement_parties(a.id) x loop
    perform public.notify(v_user, 'negotiation_requested', a.space_id, a.id, v_uid);
  end loop;

  return v_id;
end;
$$;

create or replace function public.vote_negotiation(
  p_request_id uuid,
  p_decision text,
  p_comment text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  r public.negotiation_requests;
  v_user uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_decision not in ('accept', 'reject') then
    raise exception 'invalid decision' using errcode = '22023';
  end if;

  select * into r from public.negotiation_requests where id = p_request_id for update;
  if r.id is null or r.status <> 'open' then
    raise exception 'the request is no longer open' using errcode = '22023';
  end if;
  if not exists (select 1 from public.agreement_parties(r.agreement_id) x where x = v_uid) then
    raise exception 'only the parties of the agreement can vote' using errcode = '42501';
  end if;

  -- One vote per person (primary key); the proposer already accepted.
  insert into public.negotiation_votes (request_id, user_id, decision, comment)
  values (r.id, v_uid, p_decision, nullif(trim(coalesce(p_comment, '')), ''));

  if p_decision = 'reject' then
    update public.negotiation_requests
    set status = 'rejected', resolved_at = now()
    where id = r.id;

    for v_user in select x from public.agreement_parties(r.agreement_id) x loop
      perform public.notify(v_user, 'negotiation_rejected', r.space_id, r.agreement_id, v_uid);
    end loop;
    return 'rejected';
  end if;

  return public.settle_negotiation(r.id);
end;
$$;

create or replace function public.withdraw_negotiation(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.negotiation_requests
  set status = 'withdrawn', resolved_at = now()
  where id = p_request_id
    and proposer_id = auth.uid()
    and status = 'open';

  if not found then
    raise exception 'request not found or not open' using errcode = 'P0002';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- No direct edits of title, details or category while a request is open.
create or replace function public.guard_agreement_negotiation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.title is distinct from old.title
      or new.description is distinct from old.description
      or new.category is distinct from old.category)
     and exists (
       select 1 from public.negotiation_requests r
       where r.agreement_id = old.id and r.status = 'open'
     ) then
    raise exception 'the agreement has an open negotiation' using errcode = '55006';
  end if;
  return new;
end;
$$;

create trigger agreements_guard_negotiation
before update on public.agreements
for each row execute function public.guard_agreement_negotiation();

-- A party leaving can complete the vote (everyone left accepted) or void
-- the request (the proposer left).
create or replace function public.settle_negotiation_on_party_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request uuid;
begin
  -- Deleting the agreement or the whole space also removes participants:
  -- nothing to settle then (and nothing may be written for them).
  if not exists (
    select 1
    from public.agreements a
    join public.spaces s on s.id = a.space_id
    where a.id = old.agreement_id
  ) then
    return old;
  end if;

  select r.id into v_request
  from public.negotiation_requests r
  where r.agreement_id = old.agreement_id and r.status = 'open';

  if v_request is not null then
    perform public.settle_negotiation(v_request);
  end if;
  return old;
end;
$$;

create trigger agreement_participants_settle_negotiation
after delete on public.agreement_participants
for each row execute function public.settle_negotiation_on_party_change();

-- Someone added while a request is open is a party too: tell them.
create or replace function public.notify_open_negotiation_to_new_party()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.negotiation_requests;
begin
  select * into r
  from public.negotiation_requests
  where agreement_id = new.agreement_id and status = 'open';

  if r.id is not null then
    perform public.notify(new.user_id, 'negotiation_requested', r.space_id, r.agreement_id, r.proposer_id);
  end if;
  return new;
end;
$$;

create trigger agreement_participants_notify_open_negotiation
after insert on public.agreement_participants
for each row execute function public.notify_open_negotiation_to_new_party();

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------

revoke execute on function public.agreement_parties(uuid) from public, anon, authenticated;
revoke execute on function public.settle_negotiation(uuid) from public, anon, authenticated;
revoke execute on function public.guard_agreement_negotiation() from public, anon, authenticated;
revoke execute on function public.settle_negotiation_on_party_change() from public, anon, authenticated;
revoke execute on function public.notify_open_negotiation_to_new_party() from public, anon, authenticated;

revoke execute on function public.propose_negotiation(uuid, text, text, text, uuid) from public, anon;
revoke execute on function public.vote_negotiation(uuid, text, text) from public, anon;
revoke execute on function public.withdraw_negotiation(uuid) from public, anon;
grant execute on function public.propose_negotiation(uuid, text, text, text, uuid) to authenticated;
grant execute on function public.vote_negotiation(uuid, text, text) to authenticated;
grant execute on function public.withdraw_negotiation(uuid) to authenticated;

revoke all on table public.negotiation_requests, public.negotiation_votes, public.negotiation_log from anon, authenticated;
grant select on table public.negotiation_requests, public.negotiation_votes, public.negotiation_log to authenticated;

alter table public.negotiation_requests enable row level security;
alter table public.negotiation_votes enable row level security;
alter table public.negotiation_log enable row level security;

-- Requests and votes: the parties (is_agreement_involved = author or
-- participant for non-base agreements).
create policy "negotiation_requests_select_involved"
on public.negotiation_requests for select to authenticated
using (public.is_agreement_involved(agreement_id));

create policy "negotiation_votes_select_involved"
on public.negotiation_votes for select to authenticated
using (
  exists (
    select 1 from public.negotiation_requests r
    where r.id = request_id and public.is_agreement_involved(r.agreement_id)
  )
);

-- Log: the whole space, like the agreement.
create policy "negotiation_log_select_members"
on public.negotiation_log for select to authenticated
using (public.is_space_member(space_id));
