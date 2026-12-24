-- PolyAgreement: step-by-step tutorials (walkthroughs), one per section.
-- Run in the Supabase SQL Editor after 20270108000000_invitations_existing_accounts.sql,
-- BEFORE deploying the app code that uses it.
--
-- Rules:
--   * Each section's tutorial starts on its own the first time someone opens
--     it. Finishing or closing it marks that section as seen, so it does not
--     start again there. The header button replays it at any time.
--   * "Don't show tutorials again" turns them all off; the profile page turns
--     them back on (and forgets which sections were seen).
--   * Kept per account, so it holds on every device. A separate table rather
--     than columns on profiles: space members can read each other's profiles,
--     and this is nobody else's business. Each person reads only their row.
--   * Written only through the two functions below, which validate the
--     section id and cap the list.

create table public.user_tours (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  seen text[] not null default '{}' check (
    cardinality(seen) <= 40
    and array_to_string(seen, ',') ~ '^([a-z][a-zA-Z]{0,31}(,[a-z][a-zA-Z]{0,31})*)?$'
  ),
  off boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.user_tours enable row level security;

revoke all on table public.user_tours from anon, authenticated;
grant select (user_id, seen, off) on public.user_tours to authenticated;

create policy "user_tours_select_self"
on public.user_tours for select to authenticated
using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

-- A section's tutorial was finished or closed. p_turn_off: "don't show again".
create or replace function public.mark_tour_seen(p_tour text, p_turn_off boolean default false)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_off boolean := coalesce(p_turn_off, false);
begin
  if v_uid is null then
    return 'not_authenticated';
  end if;
  if p_tour is null or p_tour !~ '^[a-z][a-zA-Z]{0,31}$' then
    return 'invalid';
  end if;

  insert into public.user_tours as t (user_id, seen, off)
  values (v_uid, array[p_tour], v_off)
  on conflict (user_id) do update
  set seen = case
        when p_tour = any (t.seen) or cardinality(t.seen) >= 40 then t.seen
        else t.seen || p_tour
      end,
      off = t.off or v_off,
      updated_at = now();

  return 'ok';
end;
$$;

-- Turn every tutorial on again (forgetting what was seen) or off.
create or replace function public.set_tours_enabled(p_enabled boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    return 'not_authenticated';
  end if;
  if p_enabled is null then
    return 'invalid';
  end if;

  insert into public.user_tours as t (user_id, seen, off)
  values (v_uid, '{}', not p_enabled)
  on conflict (user_id) do update
  set seen = case when p_enabled then '{}'::text[] else t.seen end,
      off = not p_enabled,
      updated_at = now();

  return 'ok';
end;
$$;

revoke execute on function public.mark_tour_seen(text, boolean) from public, anon;
revoke execute on function public.set_tours_enabled(boolean) from public, anon;
grant execute on function public.mark_tour_seen(text, boolean) to authenticated;
grant execute on function public.set_tours_enabled(boolean) to authenticated;
