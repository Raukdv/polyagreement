-- PolyAgreement — initial schema
-- Tables: profiles, spaces, space_members, agreements
-- Every public table has RLS enabled with explicit policies (guides/security-rules.md).

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  first_name text check (char_length(first_name) <= 80),
  last_name text check (char_length(last_name) <= 80),
  preferred_language text not null default 'es' check (preferred_language in ('es', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index profiles_email_lower_idx on public.profiles (lower(email));

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Create profile when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lang text := new.raw_user_meta_data ->> 'preferred_language';
begin
  insert into public.profiles (id, email, first_name, last_name, preferred_language)
  values (
    new.id,
    new.email,
    nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'last_name'), ''),
    case when v_lang in ('es', 'en') then v_lang else 'es' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Keep profile email/name in sync with auth.users.
create or replace function public.handle_user_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set
    email = new.email,
    first_name = coalesce(nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''), first_name),
    last_name = coalesce(nullif(trim(new.raw_user_meta_data ->> 'last_name'), ''), last_name)
  where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_updated
after update of email, raw_user_meta_data on auth.users
for each row execute function public.handle_user_updated();

-- ---------------------------------------------------------------------------
-- spaces
-- ---------------------------------------------------------------------------

create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  description text check (char_length(description) <= 1000),
  kind text not null default 'relationship' check (kind in ('relationship', 'professional', 'other')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index spaces_owner_id_idx on public.spaces (owner_id);

create trigger spaces_set_updated_at
before update on public.spaces
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- space_members
-- ---------------------------------------------------------------------------

create table public.space_members (
  space_id uuid not null references public.spaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (space_id, user_id)
);

create index space_members_user_id_idx on public.space_members (user_id);

-- The creator of a space is always its initial member (owner).
create or replace function public.handle_new_space()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.space_members (space_id, user_id, role)
  values (new.id, new.owner_id, 'owner');
  return new;
end;
$$;

create trigger on_space_created
after insert on public.spaces
for each row execute function public.handle_new_space();

-- ---------------------------------------------------------------------------
-- agreements
-- ---------------------------------------------------------------------------

create table public.agreements (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  category text not null check (category in ('base', 'negotiable', 'non_negotiable', 'boundary')),
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text check (char_length(description) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index agreements_space_category_idx on public.agreements (space_id, category);
create index agreements_author_id_idx on public.agreements (author_id);

create trigger agreements_set_updated_at
before update on public.agreements
for each row execute function public.set_updated_at();

-- An agreement cannot move to another space or change author.
create or replace function public.guard_agreement_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.space_id <> old.space_id or new.author_id <> old.author_id then
    raise exception 'space_id and author_id are immutable';
  end if;
  return new;
end;
$$;

create trigger agreements_guard_update
before update on public.agreements
for each row execute function public.guard_agreement_update();

-- ---------------------------------------------------------------------------
-- Access helpers (security definer avoids RLS recursion)
-- ---------------------------------------------------------------------------

create or replace function public.is_space_member(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.space_members m
    where m.space_id = p_space_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_space_owner(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.spaces s
    where s.id = p_space_id and s.owner_id = (select auth.uid())
  );
$$;

create or replace function public.shares_space_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.space_members a
    join public.space_members b on b.space_id = a.space_id
    where a.user_id = (select auth.uid()) and b.user_id = p_user_id
  );
$$;

-- Owner adds an already registered user to a space, looked up by email.
-- Returns a status code instead of exposing profile data.
create or replace function public.add_space_member(p_space_id uuid, p_email text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  if (select auth.uid()) is null then
    return 'not_authenticated';
  end if;

  if not exists (
    select 1 from public.spaces s
    where s.id = p_space_id and s.owner_id = (select auth.uid())
  ) then
    return 'not_owner';
  end if;

  select p.id into v_user_id
  from public.profiles p
  where lower(p.email) = lower(trim(p_email));

  if v_user_id is null then
    return 'user_not_found';
  end if;

  if exists (
    select 1 from public.space_members m
    where m.space_id = p_space_id and m.user_id = v_user_id
  ) then
    return 'already_member';
  end if;

  insert into public.space_members (space_id, user_id, role)
  values (p_space_id, v_user_id, 'member');

  return 'added';
end;
$$;

-- Function privileges: authenticated only.
revoke execute on function public.is_space_member(uuid) from public, anon;
revoke execute on function public.is_space_owner(uuid) from public, anon;
revoke execute on function public.shares_space_with(uuid) from public, anon;
revoke execute on function public.add_space_member(uuid, text) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_updated() from public, anon, authenticated;
revoke execute on function public.handle_new_space() from public, anon, authenticated;

grant execute on function public.is_space_member(uuid) to authenticated;
grant execute on function public.is_space_owner(uuid) to authenticated;
grant execute on function public.shares_space_with(uuid) to authenticated;
grant execute on function public.add_space_member(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Table privileges: explicit, least privilege. No anonymous access at all.
-- Does not depend on the project's "grant API access automatically" setting.
-- RLS still decides which rows each user can touch.
-- ---------------------------------------------------------------------------

revoke all on table public.profiles, public.spaces, public.space_members, public.agreements from anon, authenticated;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.spaces to authenticated;
grant select, delete on table public.space_members to authenticated;
grant select, insert, update, delete on table public.agreements to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.agreements enable row level security;

-- profiles: own row, plus people who share a space with me.
create policy "profiles_select_self_or_shared"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.shares_space_with(id));

create policy "profiles_insert_self"
on public.profiles for insert to authenticated
with check (id = (select auth.uid()));

create policy "profiles_update_self"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- spaces: members read; only owner writes.
create policy "spaces_select_members"
on public.spaces for select to authenticated
using (owner_id = (select auth.uid()) or public.is_space_member(id));

create policy "spaces_insert_owner"
on public.spaces for insert to authenticated
with check (owner_id = (select auth.uid()));

create policy "spaces_update_owner"
on public.spaces for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

create policy "spaces_delete_owner"
on public.spaces for delete to authenticated
using (owner_id = (select auth.uid()));

-- space_members: members read; inserts only via trigger / add_space_member().
-- Owner removes members; a member can leave. The owner row is never deleted here.
create policy "space_members_select_members"
on public.space_members for select to authenticated
using (public.is_space_member(space_id));

create policy "space_members_delete_owner_or_self"
on public.space_members for delete to authenticated
using (
  role <> 'owner'
  and (user_id = (select auth.uid()) or public.is_space_owner(space_id))
);

-- agreements: members read and create; author edits; author or owner deletes.
create policy "agreements_select_members"
on public.agreements for select to authenticated
using (public.is_space_member(space_id));

create policy "agreements_insert_members"
on public.agreements for insert to authenticated
with check (author_id = (select auth.uid()) and public.is_space_member(space_id));

create policy "agreements_update_author"
on public.agreements for update to authenticated
using (author_id = (select auth.uid()))
with check (author_id = (select auth.uid()) and public.is_space_member(space_id));

create policy "agreements_delete_author_or_owner"
on public.agreements for delete to authenticated
using (author_id = (select auth.uid()) or public.is_space_owner(space_id));
