-- PolyAgreement: values on principles (base agreements) and each person's
-- stance on them. Run in the Supabase SQL Editor after
-- 20261231000000_negotiation_notifications_read.sql.
--
--   * Value tags: a fixed catalog (translated in the app) plus custom tags
--     created per space. Any member of the space can tag a principle
--     (up to 6 tags each) and remove tags; custom tags are removed by
--     whoever created them or by the space owner. Up to 30 custom tags per
--     space.
--   * Stances: every member can mark each principle as "share", "nuance"
--     or "disagree", with an optional comment. Everyone in the space sees
--     everyone's stance (that is the point: comparing).
--   * Only principles (category 'base') take tags or stances. If an
--     agreement leaves the category, its tags and stances are removed.
--     Leaving the space removes that person's stances.
--   * AI comparison of stances: stored in space_reviews with
--     kind = 'values', same daily quota as the review.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.space_value_tags (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  label text not null check (char_length(trim(label)) between 1 and 40),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index space_value_tags_label_idx on public.space_value_tags (space_id, lower(trim(label)));
create index space_value_tags_created_by_idx on public.space_value_tags (created_by);

create table public.agreement_value_tags (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.agreements (id) on delete cascade,
  -- Filled by the trigger from the agreement.
  space_id uuid not null references public.spaces (id) on delete cascade,
  catalog_key text check (catalog_key in (
    'honesty', 'communication', 'trust', 'respect', 'care', 'empathy',
    'freedom', 'consent', 'equity', 'commitment', 'growth', 'safety'
  )),
  custom_tag_id uuid references public.space_value_tags (id) on delete cascade,
  tagged_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (num_nonnulls(catalog_key, custom_tag_id) = 1)
);

create unique index agreement_value_tags_catalog_idx
  on public.agreement_value_tags (agreement_id, catalog_key) where catalog_key is not null;
create unique index agreement_value_tags_custom_idx
  on public.agreement_value_tags (agreement_id, custom_tag_id) where custom_tag_id is not null;
create index agreement_value_tags_space_idx on public.agreement_value_tags (space_id);
create index agreement_value_tags_custom_tag_idx on public.agreement_value_tags (custom_tag_id);
create index agreement_value_tags_tagged_by_idx on public.agreement_value_tags (tagged_by);

create table public.principle_stances (
  agreement_id uuid not null references public.agreements (id) on delete cascade,
  user_id uuid not null default auth.uid(),
  -- Filled by the trigger from the agreement.
  space_id uuid not null,
  stance text not null check (stance in ('share', 'nuance', 'disagree')),
  comment text check (char_length(comment) <= 500),
  updated_at timestamptz not null default now(),
  primary key (agreement_id, user_id),
  -- Leaving the space removes the person's stances.
  foreign key (space_id, user_id) references public.space_members (space_id, user_id) on delete cascade
);

create index principle_stances_space_user_idx on public.principle_stances (space_id, user_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Tags: the agreement must be a principle; the custom tag must belong to
-- the same space; at most 6 tags per principle.
create or replace function public.prepare_agreement_value_tag()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_category text;
begin
  select a.space_id, a.category into new.space_id, v_category
  from public.agreements a
  where a.id = new.agreement_id;

  if new.space_id is null then
    raise exception 'agreement not found' using errcode = 'P0002';
  end if;
  if v_category <> 'base' then
    raise exception 'only principles take value tags' using errcode = '22023';
  end if;
  if new.custom_tag_id is not null and not exists (
    select 1 from public.space_value_tags t
    where t.id = new.custom_tag_id and t.space_id = new.space_id
  ) then
    raise exception 'tag not found in this space' using errcode = 'P0002';
  end if;
  if (select count(*) from public.agreement_value_tags v where v.agreement_id = new.agreement_id) >= 6 then
    raise exception 'too many tags' using errcode = '22023';
  end if;

  return new;
end;
$$;

create trigger agreement_value_tags_prepare
before insert on public.agreement_value_tags
for each row execute function public.prepare_agreement_value_tag();

-- Custom tags: at most 30 per space.
create or replace function public.limit_space_value_tags()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.label := trim(new.label);
  if (select count(*) from public.space_value_tags t where t.space_id = new.space_id) >= 30 then
    raise exception 'too many custom tags' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger space_value_tags_limit
before insert on public.space_value_tags
for each row execute function public.limit_space_value_tags();

-- Stances: the agreement must be a principle; space_id follows it.
create or replace function public.prepare_principle_stance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_category text;
begin
  select a.space_id, a.category into new.space_id, v_category
  from public.agreements a
  where a.id = new.agreement_id;

  if new.space_id is null then
    raise exception 'agreement not found' using errcode = 'P0002';
  end if;
  if v_category <> 'base' then
    raise exception 'only principles take stances' using errcode = '22023';
  end if;

  new.comment := nullif(trim(coalesce(new.comment, '')), '');
  new.updated_at := now();
  return new;
end;
$$;

create trigger principle_stances_prepare
before insert or update on public.principle_stances
for each row execute function public.prepare_principle_stance();

-- Leaving the principles category drops tags and stances.
create or replace function public.clear_principle_values()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.agreement_value_tags where agreement_id = new.id;
  delete from public.principle_stances where agreement_id = new.id;
  return new;
end;
$$;

create trigger agreements_clear_principle_values
after update of category on public.agreements
for each row
when (old.category = 'base' and new.category <> 'base')
execute function public.clear_principle_values();

revoke execute on function public.prepare_agreement_value_tag() from public, anon, authenticated;
revoke execute on function public.limit_space_value_tags() from public, anon, authenticated;
revoke execute on function public.prepare_principle_stance() from public, anon, authenticated;
revoke execute on function public.clear_principle_values() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- AI comparison of values: another kind of space review
-- ---------------------------------------------------------------------------

alter table public.space_reviews drop constraint space_reviews_kind_check;
alter table public.space_reviews add constraint space_reviews_kind_check
  check (kind in ('space', 'agreement', 'values'));

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------

revoke all on table public.space_value_tags, public.agreement_value_tags, public.principle_stances
  from anon, authenticated;

grant select, delete on table public.space_value_tags to authenticated;
grant insert (space_id, label) on table public.space_value_tags to authenticated;

grant select, delete on table public.agreement_value_tags to authenticated;
grant insert (agreement_id, catalog_key, custom_tag_id) on table public.agreement_value_tags to authenticated;

grant select, delete on table public.principle_stances to authenticated;
grant insert (agreement_id, stance, comment) on table public.principle_stances to authenticated;
grant update (stance, comment) on table public.principle_stances to authenticated;

alter table public.space_value_tags enable row level security;
alter table public.agreement_value_tags enable row level security;
alter table public.principle_stances enable row level security;

create policy "space_value_tags_select_members"
on public.space_value_tags for select to authenticated
using (public.is_space_member(space_id));

create policy "space_value_tags_insert_members"
on public.space_value_tags for insert to authenticated
with check (created_by = (select auth.uid()) and public.is_space_member(space_id));

create policy "space_value_tags_delete_creator_or_owner"
on public.space_value_tags for delete to authenticated
using (
  public.is_space_member(space_id)
  and (created_by = (select auth.uid()) or public.is_space_owner(space_id))
);

create policy "agreement_value_tags_select_members"
on public.agreement_value_tags for select to authenticated
using (public.is_space_member(space_id));

create policy "agreement_value_tags_insert_members"
on public.agreement_value_tags for insert to authenticated
with check (tagged_by = (select auth.uid()) and public.is_space_member(space_id));

create policy "agreement_value_tags_delete_members"
on public.agreement_value_tags for delete to authenticated
using (public.is_space_member(space_id));

create policy "principle_stances_select_members"
on public.principle_stances for select to authenticated
using (public.is_space_member(space_id));

create policy "principle_stances_insert_own"
on public.principle_stances for insert to authenticated
with check (user_id = (select auth.uid()) and public.is_space_member(space_id));

create policy "principle_stances_update_own"
on public.principle_stances for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()) and public.is_space_member(space_id));

create policy "principle_stances_delete_own"
on public.principle_stances for delete to authenticated
using (user_id = (select auth.uid()));
