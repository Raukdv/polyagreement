-- "What I need and how": an optional text under the details of negotiable,
-- non-negotiable and limit agreements (principles do not have it). It is part
-- of the agreement's text, like the title and the details:
--   * the history keeps it (with the version before), and restoring a version
--     brings it back;
--   * changing it asks everyone to confirm again and notifies them;
--   * an open proposal locks it, and proposals can change it.

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------

alter table public.agreements
  add column needs text constraint agreements_needs_length check (char_length(needs) <= 2000),
  add constraint agreements_needs_not_base check (needs is null or category <> 'base');

alter table public.negotiation_requests
  add column proposed_needs text
    constraint negotiation_requests_proposed_needs_length check (char_length(proposed_needs) <= 2000);

alter table public.negotiation_log
  add column old_needs text,
  add column new_needs text;

alter table public.agreement_history
  add column needs text,
  add column old_needs text;

-- ---------------------------------------------------------------------------
-- History
-- ---------------------------------------------------------------------------

create or replace function public.agreement_history_on_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.agreement_history (agreement_id, actor_id, kind, title, description, needs, category, visibility)
  values (new.id, coalesce(auth.uid(), new.author_id), 'created', new.title, new.description, new.needs, new.category, new.visibility);
  -- Writing it is confirming it.
  insert into public.agreement_confirmations (agreement_id, user_id)
  values (new.id, new.author_id)
  on conflict do nothing;
  return new;
end;
$$;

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
     or new.needs is distinct from old.needs
     or new.category is distinct from old.category then
    -- An accepted proposal is applied in the same transaction that closes it.
    select r.id, r.proposer_id into v_request, v_proposer
    from public.negotiation_requests r
    where r.agreement_id = new.id and r.status = 'accepted' and r.resolved_at = now()
    limit 1;

    insert into public.agreement_history (
      agreement_id, actor_id, kind,
      title, description, needs, category, old_title, old_description, old_needs, old_category,
      request_id, restored_from
    ) values (
      new.id,
      coalesce(v_proposer, auth.uid()),
      case when v_request is not null then 'negotiated' when v_restored is not null then 'restored' else 'edited' end,
      new.title, new.description, new.needs, new.category, old.title, old.description, old.needs, old.category,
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
     and v_agreement.description is not distinct from v_version.description
     and v_agreement.needs is not distinct from v_version.needs then
    raise exception 'already the current version' using errcode = '22023';
  end if;

  perform set_config('polyagreement.restore_from', v_version.id::text, true);
  update public.agreements
  set title = v_version.title, description = v_version.description, needs = v_version.needs
  where id = v_agreement.id;
  perform set_config('polyagreement.restore_from', '', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- Edit lock and notices
-- ---------------------------------------------------------------------------

create or replace function public.guard_agreement_negotiation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.title is distinct from old.title
      or new.description is distinct from old.description
      or new.needs is distinct from old.needs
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

create or replace function public.notify_agreement_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  if new.title is not distinct from old.title
     and new.description is not distinct from old.description
     and new.needs is not distinct from old.needs
     and new.category is not distinct from old.category then
    return new;
  end if;
  -- An accepted proposal already sends its own notice.
  if exists (
    select 1 from public.negotiation_requests r
    where r.agreement_id = new.id and r.status = 'accepted' and r.resolved_at = now()
  ) then
    return new;
  end if;

  for v_user in
    select m.user_id from public.space_members m
    where new.category = 'base' and m.space_id = new.space_id
    union
    select p.user_id from public.agreement_participants p
    where new.category <> 'base' and p.agreement_id = new.id
  loop
    if public.user_can_see_agreement(v_user, new.id) then
      perform public.notify(v_user, 'agreement_updated', new.space_id, new.id, auth.uid());
    end if;
  end loop;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Proposals
-- ---------------------------------------------------------------------------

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
  set title = r.proposed_title, description = r.proposed_description, needs = r.proposed_needs
  where id = a.id;

  insert into public.negotiation_log (
    agreement_id, space_id, request_id, proposer_id,
    old_title, old_description, old_needs, new_title, new_description, new_needs, accepted_by
  ) values (
    a.id, a.space_id, r.id, r.proposer_id,
    a.title, a.description, a.needs, r.proposed_title, r.proposed_description, r.proposed_needs, v_accepted
  );

  for v_user in select x from public.agreement_parties(a.id) x loop
    perform public.notify(v_user, 'negotiation_accepted', a.space_id, a.id, auth.uid());
  end loop;

  return 'accepted';
end;
$$;

-- New argument (the proposed "what I need and how"): replace the function.
drop function public.propose_negotiation(uuid, text, text, text, uuid);

create function public.propose_negotiation(
  p_agreement_id uuid,
  p_title text,
  p_description text,
  p_reason text,
  p_parent_id uuid default null,
  p_needs text default null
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
  p_needs := nullif(trim(coalesce(p_needs, '')), '');
  p_reason := nullif(trim(coalesce(p_reason, '')), '');

  if p_title = a.title
     and p_description is not distinct from a.description
     and p_needs is not distinct from a.needs then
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
    proposed_title, proposed_description, proposed_needs, reason
  ) values (
    a.id, a.space_id, v_uid, p_parent_id, p_title, p_description, p_needs, p_reason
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

-- ---------------------------------------------------------------------------
-- Permissions (create or replace keeps them; restated to be explicit)
-- ---------------------------------------------------------------------------

revoke execute on function public.agreement_history_on_insert() from public, anon, authenticated;
revoke execute on function public.agreement_history_on_update() from public, anon, authenticated;
revoke execute on function public.guard_agreement_negotiation() from public, anon, authenticated;
revoke execute on function public.notify_agreement_updated() from public, anon, authenticated;
revoke execute on function public.settle_negotiation(uuid) from public, anon, authenticated;

revoke execute on function public.restore_agreement_version(uuid) from public, anon;
grant execute on function public.restore_agreement_version(uuid) to authenticated;

revoke execute on function public.propose_negotiation(uuid, text, text, text, uuid, text) from public, anon;
grant execute on function public.propose_negotiation(uuid, text, text, text, uuid, text) to authenticated;
