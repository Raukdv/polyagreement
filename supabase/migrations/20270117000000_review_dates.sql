-- PolyAgreement: review dates and trial agreements.
-- Run in the Supabase SQL Editor after 20270116000000_space_transferred_notice.sql.
--
-- Rules:
--   * The author of an agreement can give it a review date ("revisar el 1 de
--     marzo"): from today up to two years ahead. Negotiables can also be
--     marked as a trial ("lo probamos un mes"); the date is then when the
--     trial ends. Removing the date ends the trial too.
--   * Setting, changing or removing the date is stored in the history and
--     sent to the others in the agreement (principles: the whole space).
--   * A daily pg_cron job (13:00 UTC, with the reminders) looks for dates
--     that arrived. The agreement is marked "to review", everyone in it gets
--     a notice in the bell (no email), and its confirmations are cleared:
--     it goes back to "proposed" and each person confirms again if it still
--     works. When everyone has confirmed, the review is done and the date is
--     removed (a trial that everyone confirms becomes a normal agreement).
--   * Principles and agreements with a single person are not confirmed: their
--     author marks them as reviewed instead.
--   * The "to review" state is written only by the database (job, triggers
--     and mark_agreement_reviewed); clients cannot change it.

begin;

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------

alter table public.agreements
  add column review_on date,
  add column is_trial boolean not null default false,
  add column review_pending boolean not null default false;

create index agreements_review_due_idx on public.agreements (review_on)
  where review_on is not null and not review_pending;

-- History: the date (and whether it was a trial) of each review event.
alter table public.agreement_history
  add column review_on date,
  add column trial boolean;

alter table public.agreement_history drop constraint agreement_history_kind_check;
alter table public.agreement_history add constraint agreement_history_kind_check check (kind in (
  'initial', 'created', 'edited', 'negotiated', 'restored',
  'visibility',
  'participant_added', 'participant_removed',
  'external_added', 'external_removed',
  'link_added', 'link_removed',
  'value_added', 'value_removed',
  'confirmed', 'accepted',
  'review_set', 'review_cleared', 'review_due', 'reviewed'
));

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
  'review_set', 'review_cleared', 'review_due'
));

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- True inside the job and the functions below, which may change the review state.
create or replace function public.review_internal()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(current_setting('polyagreement.review_internal', true), '') = 'on';
$$;

-- Who hears about an agreement's review: its parties, or the whole space for principles.
create or replace function public.agreement_review_people(p_agreement_id uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id
  from public.agreements a
  join public.space_members m on m.space_id = a.space_id
  where a.id = p_agreement_id and a.category = 'base'
  union
  select x
  from public.agreements a
  cross join lateral public.agreement_parties(a.id) x
  where a.id = p_agreement_id and a.category <> 'base';
$$;

-- ---------------------------------------------------------------------------
-- Triggers: validate, record and notify
-- ---------------------------------------------------------------------------

create or replace function public.guard_agreement_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_internal boolean := public.review_internal();
begin
  if tg_op = 'INSERT' then
    new.review_pending := false;
  elsif new.review_pending is distinct from old.review_pending and not v_internal then
    raise exception 'the review state is set by the database' using errcode = '42501';
  end if;

  if not v_internal
     and new.review_on is not null
     and (tg_op = 'INSERT' or new.review_on is distinct from old.review_on)
     and (new.review_on < current_date or new.review_on > current_date + 730) then
    raise exception 'the review date must be between today and two years ahead' using errcode = '22023';
  end if;

  -- A new or removed date ends the review in progress.
  if tg_op = 'UPDATE' and not v_internal and new.review_on is distinct from old.review_on then
    new.review_pending := false;
  end if;

  -- Trials are negotiables with an end date.
  if new.is_trial and (new.category <> 'negotiable' or new.review_on is null) then
    new.is_trial := false;
  end if;
  return new;
end;
$$;

create trigger agreements_guard_review
before insert or update on public.agreements
for each row execute function public.guard_agreement_review();

create or replace function public.agreement_review_on_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_kind text;
begin
  if public.review_internal() then
    return new;
  end if;
  if tg_op = 'INSERT' and new.review_on is null then
    return new;
  end if;
  if tg_op = 'UPDATE'
     and new.review_on is not distinct from old.review_on
     and new.is_trial is not distinct from old.is_trial then
    return new;
  end if;

  v_kind := case when new.review_on is null then 'review_cleared' else 'review_set' end;
  insert into public.agreement_history (agreement_id, actor_id, kind, review_on, trial)
  values (new.id, coalesce(auth.uid(), new.author_id), v_kind, new.review_on, new.is_trial);

  -- A new agreement: the people added to it get their own notice.
  if tg_op = 'INSERT' then
    return new;
  end if;

  for v_user in select x from public.agreement_review_people(new.id) x loop
    if public.user_can_see_agreement(v_user, new.id) then
      perform public.notify(
        v_user, v_kind, new.space_id, new.id, auth.uid(),
        case when new.review_on is null then null
             else (case when new.is_trial then 'trial:' else '' end) || new.review_on::text end
      );
    end if;
  end loop;
  return new;
end;
$$;

create trigger agreements_review_change
after insert or update on public.agreements
for each row execute function public.agreement_review_on_change();

-- Everyone confirmed again: the review is done.
create or replace function public.agreement_review_done()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.agreements a where a.id = new.agreement_id and a.review_pending) then
    perform set_config('polyagreement.review_internal', 'on', true);
    update public.agreements
    set review_on = null, is_trial = false, review_pending = false
    where id = new.agreement_id;
    perform set_config('polyagreement.review_internal', '', true);

    insert into public.agreement_history (agreement_id, actor_id, kind)
    values (new.agreement_id, new.actor_id, 'reviewed');
  end if;
  return new;
end;
$$;

create trigger agreement_history_review_done
after insert on public.agreement_history
for each row when (new.kind = 'accepted')
execute function public.agreement_review_done();

-- ---------------------------------------------------------------------------
-- RPC: the author marks a principle or a single-person agreement as reviewed
-- ---------------------------------------------------------------------------

create or replace function public.mark_agreement_reviewed(p_agreement_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agreement public.agreements;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into v_agreement from public.agreements a where a.id = p_agreement_id for update;
  if v_agreement.id is null or not public.can_see_agreement(v_agreement.id) then
    raise exception 'agreement not found' using errcode = 'P0002';
  end if;
  if v_agreement.author_id is distinct from auth.uid() then
    raise exception 'only the author marks it as reviewed' using errcode = '42501';
  end if;
  if not v_agreement.review_pending then
    raise exception 'there is nothing to review' using errcode = '22023';
  end if;
  if v_agreement.category <> 'base' and (select count(*) from public.agreement_parties(v_agreement.id)) > 1 then
    raise exception 'everyone in it confirms it instead' using errcode = '22023';
  end if;

  perform set_config('polyagreement.review_internal', 'on', true);
  update public.agreements
  set review_on = null, is_trial = false, review_pending = false
  where id = v_agreement.id;
  perform set_config('polyagreement.review_internal', '', true);

  insert into public.agreement_history (agreement_id, actor_id, kind)
  values (v_agreement.id, auth.uid(), 'reviewed');
end;
$$;

-- ---------------------------------------------------------------------------
-- Daily job
-- ---------------------------------------------------------------------------

-- Marks every agreement whose date arrived as "to review", asks its people to
-- confirm it again and notifies them. Returns how many were marked.
create or replace function public.run_due_reviews()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_user uuid;
  v_count integer := 0;
begin
  perform set_config('polyagreement.review_internal', 'on', true);

  for r in
    select a.id, a.space_id, a.category, a.review_on, a.is_trial
    from public.agreements a
    where a.review_on is not null and a.review_on <= current_date and not a.review_pending
    order by a.review_on
    for update
  loop
    update public.agreements set review_pending = true where id = r.id;

    -- Everyone confirms again whether it still works (not principles, not a single person).
    if r.category <> 'base' and (select count(*) from public.agreement_parties(r.id)) > 1 then
      delete from public.agreement_confirmations where agreement_id = r.id;
    end if;

    insert into public.agreement_history (agreement_id, kind, review_on, trial)
    values (r.id, 'review_due', r.review_on, r.is_trial);

    for v_user in select x from public.agreement_review_people(r.id) x loop
      if public.user_can_see_agreement(v_user, r.id) then
        perform public.notify(v_user, 'review_due', r.space_id, r.id, null, case when r.is_trial then 'trial' end);
      end if;
    end loop;
    v_count := v_count + 1;
  end loop;

  perform set_config('polyagreement.review_internal', '', true);
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke execute on function public.review_internal() from public, anon, authenticated;
revoke execute on function public.agreement_review_people(uuid) from public, anon, authenticated;
revoke execute on function public.guard_agreement_review() from public, anon, authenticated;
revoke execute on function public.agreement_review_on_change() from public, anon, authenticated;
revoke execute on function public.agreement_review_done() from public, anon, authenticated;
revoke execute on function public.run_due_reviews() from public, anon, authenticated;
revoke execute on function public.mark_agreement_reviewed(uuid) from public, anon;
grant execute on function public.mark_agreement_reviewed(uuid) to authenticated;

commit;

-- ---------------------------------------------------------------------------
-- Schedule (pg_cron). Same name again replaces the job, so re-running is safe.
-- ---------------------------------------------------------------------------

select cron.schedule(
  'polyagreement-daily-reviews',
  '0 13 * * *',
  $$select public.run_due_reviews();$$
);
