-- Modular spaces: each space chooses which agreement categories it uses
-- (principles, negotiable, non-negotiable, limits) and whether it uses safe
-- words. Chosen when the space is created; only the owner changes it later
-- (the spaces update policy already allows only the owner).
--
-- Turning a category or safe words off hides them and keeps everything:
-- agreements, notes, history, links and answers stay in the database and come
-- back when it is turned on again. Here the database only refuses new things
-- where they are off (new agreements in an off category, proposals on
-- negotiables when negotiables are off, new safe words or safe word links when
-- safe words are off), and the daily review job and the check-in (round) skip
-- off categories. The app hides the rest.
--
-- Existing spaces keep everything on.

begin;

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------

-- At least one category, only known ones, no repeats.
create or replace function public.valid_space_categories(p_categories text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_categories is not null
    and cardinality(p_categories) between 1 and 4
    and p_categories <@ array['base', 'negotiable', 'non_negotiable', 'boundary']
    and cardinality(p_categories) = (select count(distinct c) from unnest(p_categories) c);
$$;

alter table public.spaces
  add column categories text[] not null default array['base', 'negotiable', 'non_negotiable', 'boundary'],
  add column safe_words_enabled boolean not null default true;

alter table public.spaces
  add constraint spaces_categories_check check (public.valid_space_categories(categories)),
  -- Safe words are linked from negotiable, non-negotiable and limit agreements.
  add constraint spaces_safe_words_check check (
    not safe_words_enabled or categories && array['negotiable', 'non_negotiable', 'boundary']
  );

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.category_enabled(p_space_id uuid, p_category text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.spaces s where s.id = p_space_id and p_category = any (s.categories)
  );
$$;

create or replace function public.safe_words_enabled(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.safe_words_enabled from public.spaces s where s.id = p_space_id), false);
$$;

-- ---------------------------------------------------------------------------
-- Guards
-- ---------------------------------------------------------------------------

-- No new agreements (or moves) into a category the space has turned off.
create or replace function public.guard_agreement_category_enabled()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (tg_op = 'INSERT' or new.category is distinct from old.category)
     and not public.category_enabled(new.space_id, new.category) then
    raise exception 'category_off' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger agreements_category_enabled
before insert or update of category on public.agreements
for each row execute function public.guard_agreement_category_enabled();

-- No new proposals on negotiables while negotiables are off.
create or replace function public.guard_negotiation_category_enabled()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.category_enabled(new.space_id, 'negotiable') then
    raise exception 'category_off' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger negotiation_requests_category_enabled
before insert on public.negotiation_requests
for each row execute function public.guard_negotiation_category_enabled();

-- No new safe words, and no new links to them, while safe words are off.
create or replace function public.guard_safe_words_enabled()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_space uuid;
begin
  if tg_table_name = 'safe_words' then
    v_space := new.space_id;
  else
    select w.space_id into v_space from public.safe_words w where w.id = new.safe_word_id;
  end if;
  if v_space is not null and not public.safe_words_enabled(v_space) then
    raise exception 'safe_words_off' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger safe_words_enabled
before insert on public.safe_words
for each row execute function public.guard_safe_words_enabled();

create trigger agreement_safe_words_enabled
before insert on public.agreement_safe_words
for each row execute function public.guard_safe_words_enabled();

-- ---------------------------------------------------------------------------
-- Daily review job: skip agreements of off categories. Their date stays due,
-- so turning the category on again picks them up on the next run.
-- ---------------------------------------------------------------------------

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
    join public.spaces s on s.id = a.space_id
    where a.review_on is not null and a.review_on <= current_date and not a.review_pending
      and a.category = any (s.categories)
    order by a.review_on
    for update of a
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
-- Check-in (round): only agreements of the categories that are on.
-- ---------------------------------------------------------------------------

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
    join public.spaces s on s.id = a.space_id and a.category = any (s.categories)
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
    join public.spaces s on s.id = r.space_id
    join public.space_members m on m.space_id = r.space_id
    join public.agreements a on a.space_id = r.space_id and a.category = any (s.categories)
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
  if not exists (
    select 1 from public.agreements a
    join public.spaces s on s.id = a.space_id
    where a.space_id = p_space_id and a.category = any (s.categories)
  ) then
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

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke execute on function public.valid_space_categories(text[]) from public, anon;
grant execute on function public.valid_space_categories(text[]) to authenticated;
revoke execute on function public.category_enabled(uuid, text) from public, anon, authenticated;
revoke execute on function public.safe_words_enabled(uuid) from public, anon, authenticated;
revoke execute on function public.guard_agreement_category_enabled() from public, anon, authenticated;
revoke execute on function public.guard_negotiation_category_enabled() from public, anon, authenticated;
revoke execute on function public.guard_safe_words_enabled() from public, anon, authenticated;
revoke execute on function public.run_due_reviews() from public, anon, authenticated;
revoke execute on function public.round_is_party(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.round_complete(uuid) from public, anon, authenticated;
revoke execute on function public.start_space_round(uuid) from public, anon;
grant execute on function public.start_space_round(uuid) to authenticated;

commit;
