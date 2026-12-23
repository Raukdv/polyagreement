-- PolyAgreement: external people (without an account) in a space. Run in the
-- Supabase SQL Editor after 20270103000000_member_bonds.sql.
--
--   * Any member adds someone from outside the space (a partner of a member,
--     a metamour...) with a name or alias (40) and an optional short note
--     (200). Nothing else is stored: they are third parties who did not sign
--     up. Only whoever added them and the space owner edit or delete them.
--     At most 30 per space; names are unique per space (case ignored).
--   * Each member sets their own bond with an external person, with the same
--     catalog as bonds between members (1-3 types) and an optional name for
--     them. The whole space sees external people and their bonds.
--   * Negotiables, non-negotiables and boundaries can say which external
--     people they affect (informative only). The agreement's author, the
--     space owner and the people involved manage that. Principles apply to
--     the whole space, so they take none; moving an agreement to principles
--     clears it.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.external_people (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  note text check (char_length(note) between 1 and 200),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index external_people_space_name_key on public.external_people (space_id, lower(name));
create index external_people_created_by_idx on public.external_people (created_by);

create table public.external_bonds (
  external_id uuid not null references public.external_people (id) on delete cascade,
  user_id uuid not null default auth.uid(),
  -- Filled from the external person by a trigger.
  space_id uuid not null,
  types text[] not null check (
    cardinality(types) between 1 and 3
    -- Same catalog as member_bonds: keep both lists in step.
    and types <@ array[
      -- Affective and sexual
      'partner', 'nesting_partner', 'anchor_partner', 'comet_partner', 'married', 'engaged',
      'sexoaffective', 'romantic', 'sexual', 'casual', 'exploring', 'ex_partner', 'metamor',
      -- Friendship
      'friends', 'best_friends', 'intimate_friends', 'friends_with_benefits', 'queerplatonic', 'acquaintances',
      -- Family
      'parent_child', 'siblings', 'grandparent_grandchild', 'extended_family', 'in_laws', 'coparents',
      'chosen_family', 'guardianship',
      -- Living together and care
      'roommates', 'neighbors', 'caregiving',
      -- Professional
      'business_partners', 'cofounders', 'employment', 'coworkers', 'client_provider', 'mentorship',
      'consulting', 'collaboration', 'investment', 'contracting'
    ]::text[]
  ),
  -- How this member calls the external person.
  name text check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (external_id, user_id),
  foreign key (space_id, user_id) references public.space_members (space_id, user_id) on delete cascade
);

create index external_bonds_space_user_idx on public.external_bonds (space_id, user_id);

create table public.agreement_external_people (
  agreement_id uuid not null references public.agreements (id) on delete cascade,
  external_id uuid not null references public.external_people (id) on delete cascade,
  -- Filled from the agreement by a trigger. Not part of the primary key, so
  -- the API does not read this table as a second spaces <-> agreements path.
  space_id uuid not null references public.spaces (id) on delete cascade,
  added_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (agreement_id, external_id)
);

create index agreement_external_people_external_idx on public.agreement_external_people (external_id);
create index agreement_external_people_space_idx on public.agreement_external_people (space_id);
create index agreement_external_people_added_by_idx on public.agreement_external_people (added_by);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Tidy name and note; at most 30 per space.
create or replace function public.prepare_external_person()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.name := regexp_replace(trim(new.name), '\s+', ' ', 'g');
  new.note := nullif(trim(coalesce(new.note, '')), '');
  if tg_op = 'INSERT'
     and (select count(*) from public.external_people e where e.space_id = new.space_id) >= 30 then
    raise exception 'too many external people' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger external_people_prepare
before insert or update of name, note on public.external_people
for each row execute function public.prepare_external_person();

create trigger external_people_updated_at
before update on public.external_people
for each row execute function public.set_updated_at();

-- Bond with an external person: space from the person, distinct types in
-- the order chosen, tidy name.
create or replace function public.prepare_external_bond()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    select e.space_id into new.space_id from public.external_people e where e.id = new.external_id;
    if new.space_id is null then
      raise exception 'external person not found' using errcode = 'P0002';
    end if;
  end if;
  new.types := array(
    select u.t from unnest(new.types) with ordinality as u(t, i)
    group by u.t order by min(u.i)
  );
  new.name := nullif(regexp_replace(trim(coalesce(new.name, '')), '\s+', ' ', 'g'), '');
  return new;
end;
$$;

create trigger external_bonds_prepare
before insert or update of types, name on public.external_bonds
for each row execute function public.prepare_external_bond();

create trigger external_bonds_updated_at
before update on public.external_bonds
for each row execute function public.set_updated_at();

-- "Affects": same space, and not on principles.
create or replace function public.prepare_agreement_external_person()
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
  if v_category = 'base' then
    raise exception 'principles apply to the whole space' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.external_people e
    where e.id = new.external_id and e.space_id = new.space_id
  ) then
    raise exception 'external person not found' using errcode = 'P0002';
  end if;
  return new;
end;
$$;

create trigger agreement_external_people_prepare
before insert on public.agreement_external_people
for each row execute function public.prepare_agreement_external_person();

create or replace function public.clear_agreement_external_people()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.agreement_external_people where agreement_id = new.id;
  return new;
end;
$$;

create trigger agreements_clear_external_people
after update of category on public.agreements
for each row
when (old.category <> 'base' and new.category = 'base')
execute function public.clear_agreement_external_people();

revoke execute on function public.prepare_external_person() from public, anon, authenticated;
revoke execute on function public.prepare_external_bond() from public, anon, authenticated;
revoke execute on function public.prepare_agreement_external_person() from public, anon, authenticated;
revoke execute on function public.clear_agreement_external_people() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------

revoke all on table public.external_people, public.external_bonds, public.agreement_external_people
  from anon, authenticated;

grant select, delete on table public.external_people to authenticated;
grant insert (space_id, name, note) on table public.external_people to authenticated;
grant update (name, note) on table public.external_people to authenticated;

grant select, delete on table public.external_bonds to authenticated;
grant insert (external_id, types, name) on table public.external_bonds to authenticated;
grant update (types, name) on table public.external_bonds to authenticated;

grant select, delete on table public.agreement_external_people to authenticated;
grant insert (agreement_id, external_id) on table public.agreement_external_people to authenticated;

alter table public.external_people enable row level security;
alter table public.external_bonds enable row level security;
alter table public.agreement_external_people enable row level security;

-- External people: the space sees them; any member adds; whoever added
-- them or the space owner edits or deletes.
create policy "external_people_select_members"
on public.external_people for select to authenticated
using (public.is_space_member(space_id));

create policy "external_people_insert_members"
on public.external_people for insert to authenticated
with check (public.is_space_member(space_id) and created_by = (select auth.uid()));

create policy "external_people_update_creator_or_owner"
on public.external_people for update to authenticated
using (public.is_space_member(space_id) and (created_by = (select auth.uid()) or public.is_space_owner(space_id)))
with check (public.is_space_member(space_id) and (created_by = (select auth.uid()) or public.is_space_owner(space_id)));

create policy "external_people_delete_creator_or_owner"
on public.external_people for delete to authenticated
using (public.is_space_member(space_id) and (created_by = (select auth.uid()) or public.is_space_owner(space_id)));

-- Bonds with external people: the space sees them; each member only
-- writes their own.
create policy "external_bonds_select_members"
on public.external_bonds for select to authenticated
using (public.is_space_member(space_id));

create policy "external_bonds_insert_own"
on public.external_bonds for insert to authenticated
with check (user_id = (select auth.uid()) and public.is_space_member(space_id));

create policy "external_bonds_update_own"
on public.external_bonds for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "external_bonds_delete_own"
on public.external_bonds for delete to authenticated
using (user_id = (select auth.uid()));

-- "Affects": the space sees it; the agreement's author, the space owner
-- and the people involved add or remove it.
create policy "agreement_external_people_select_members"
on public.agreement_external_people for select to authenticated
using (public.is_space_member(space_id));

create policy "agreement_external_people_insert_involved"
on public.agreement_external_people for insert to authenticated
with check (
  public.is_space_member(space_id)
  and (public.can_manage_agreement(agreement_id) or public.is_agreement_participant(agreement_id))
);

create policy "agreement_external_people_delete_involved"
on public.agreement_external_people for delete to authenticated
using (
  public.is_space_member(space_id)
  and (public.can_manage_agreement(agreement_id) or public.is_agreement_participant(agreement_id))
);
