-- PolyAgreement: bonds between two members of a space. Run in the
-- Supabase SQL Editor after 20270102000000_space_relationship_types.sql.
--
--   * One bond per pair of members in a space (stored as user_a < user_b),
--     with 1-3 neutral types from a fixed catalog (translated in the app),
--     an optional label for the bond and, for each person, an optional
--     name for the other one ("girlfriend", "my boss"...).
--   * Either of the two people sets, changes or removes it; each one only
--     edits their own name for the other. The other person gets a
--     notification. Nobody else can touch a bond.
--   * The whole space sees every bond (members panel, future map).
--   * Writes go through security definer functions (RPC); clients only read.
--     Leaving the space removes that person's bonds.

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table public.member_bonds (
  space_id uuid not null references public.spaces (id) on delete cascade,
  user_a uuid not null,
  user_b uuid not null,
  types text[] not null check (
    cardinality(types) between 1 and 3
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
  label text check (char_length(label) between 1 and 40),
  -- How user_a calls user_b, and how user_b calls user_a.
  name_by_a text check (char_length(name_by_a) between 1 and 40),
  name_by_b text check (char_length(name_by_b) between 1 and 40),
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (space_id, user_a, user_b),
  check (user_a < user_b),
  foreign key (space_id, user_a) references public.space_members (space_id, user_id) on delete cascade,
  foreign key (space_id, user_b) references public.space_members (space_id, user_id) on delete cascade
);

create index member_bonds_user_a_idx on public.member_bonds (space_id, user_a);
create index member_bonds_user_b_idx on public.member_bonds (space_id, user_b);
create index member_bonds_updated_by_idx on public.member_bonds (updated_by);

-- ---------------------------------------------------------------------------
-- Notifications: new event type
-- ---------------------------------------------------------------------------

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (
  type in (
    'space_added', 'agreement_added', 'base_added', 'note_added',
    'negotiation_requested', 'negotiation_accepted', 'negotiation_rejected',
    'reminder', 'bond_updated'
  )
);

-- ---------------------------------------------------------------------------
-- RPC
-- ---------------------------------------------------------------------------

create or replace function public.set_member_bond(
  p_space_id uuid,
  p_other_id uuid,
  p_types text[],
  p_label text default null,
  p_my_name text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_a uuid;
  v_b uuid;
  v_types text[];
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_other_id is null or p_other_id = v_uid then
    raise exception 'a bond needs another person' using errcode = '22023';
  end if;
  if not exists (select 1 from public.space_members where space_id = p_space_id and user_id = v_uid)
     or not exists (select 1 from public.space_members where space_id = p_space_id and user_id = p_other_id) then
    raise exception 'both people must be members of the space' using errcode = '42501';
  end if;

  -- Distinct, keeping the order they were chosen in (the check validates them).
  v_types := array(
    select u.t from unnest(coalesce(p_types, '{}')) with ordinality as u(t, i)
    group by u.t order by min(u.i)
  );
  p_label := nullif(regexp_replace(trim(coalesce(p_label, '')), '\s+', ' ', 'g'), '');
  p_my_name := nullif(regexp_replace(trim(coalesce(p_my_name, '')), '\s+', ' ', 'g'), '');

  v_a := least(v_uid, p_other_id);
  v_b := greatest(v_uid, p_other_id);

  insert into public.member_bonds (space_id, user_a, user_b, types, label, name_by_a, name_by_b, updated_by)
  values (
    p_space_id, v_a, v_b, v_types, p_label,
    case when v_uid = v_a then p_my_name end,
    case when v_uid = v_b then p_my_name end,
    v_uid
  )
  on conflict (space_id, user_a, user_b) do update
  set types = excluded.types,
      label = excluded.label,
      -- Each person only changes their own name for the other one.
      name_by_a = case when v_uid = v_a then excluded.name_by_a else public.member_bonds.name_by_a end,
      name_by_b = case when v_uid = v_b then excluded.name_by_b else public.member_bonds.name_by_b end,
      updated_by = v_uid,
      updated_at = now();

  perform public.notify(p_other_id, 'bond_updated', p_space_id, null, v_uid);
end;
$$;

create or replace function public.remove_member_bond(p_space_id uuid, p_other_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  delete from public.member_bonds
  where space_id = p_space_id
    and user_a = least(v_uid, p_other_id)
    and user_b = greatest(v_uid, p_other_id);

  if not found then
    raise exception 'bond not found' using errcode = 'P0002';
  end if;

  perform public.notify(p_other_id, 'bond_updated', p_space_id, null, v_uid);
end;
$$;

revoke execute on function public.set_member_bond(uuid, uuid, text[], text, text) from public, anon;
revoke execute on function public.remove_member_bond(uuid, uuid) from public, anon;
grant execute on function public.set_member_bond(uuid, uuid, text[], text, text) to authenticated;
grant execute on function public.remove_member_bond(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------

revoke all on table public.member_bonds from anon, authenticated;
grant select on table public.member_bonds to authenticated;

alter table public.member_bonds enable row level security;

create policy "member_bonds_select_members"
on public.member_bonds for select to authenticated
using (public.is_space_member(space_id));
