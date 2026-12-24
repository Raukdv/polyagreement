-- Bonds: up to 4 types, and kin types never together with romantic or sexual ones.
-- Run in the Supabase SQL Editor after 20270109000000_user_tours.sql.
--
-- The same person can be a partner and a business partner, a sibling and a
-- cofounder…: 4 types instead of 3. A bond can't mix an intimate type
-- (romantic or sexual, past ones too; not metamor, which is a partner's
-- partner) with blood kin or guardianship. In-laws, chosen family and
-- co-parents are not kin here. The app checks the same rule
-- (src/lib/types.ts: INTIMATE_BONDS, KIN_BONDS); keep both in step.

begin;

-- ---------------------------------------------------------------------------
-- Shared rule
-- ---------------------------------------------------------------------------

create or replace function public.bond_types_ok(p_types text[])
returns boolean
language sql
immutable
parallel safe
set search_path = ''
as $$
  select p_types is not null
    and cardinality(p_types) between 1 and 4
    and p_types <@ array[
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
    and not (
      p_types && array[
        'partner', 'nesting_partner', 'anchor_partner', 'comet_partner', 'married', 'engaged',
        'sexoaffective', 'romantic', 'sexual', 'casual', 'exploring', 'ex_partner',
        'intimate_friends', 'friends_with_benefits'
      ]::text[]
      and p_types && array[
        'parent_child', 'siblings', 'grandparent_grandchild', 'extended_family', 'guardianship'
      ]::text[]
    );
$$;

comment on function public.bond_types_ok(text[]) is
  'Bond types: 1 to 4 from the catalog, never an intimate type together with kin or guardianship.';

-- ---------------------------------------------------------------------------
-- Checks (existing rows already follow the rule: verified read-only before)
-- ---------------------------------------------------------------------------

alter table public.member_bonds drop constraint member_bonds_types_check;
alter table public.member_bonds add constraint member_bonds_types_check check (public.bond_types_ok(types));

alter table public.external_bonds drop constraint external_bonds_types_check;
alter table public.external_bonds add constraint external_bonds_types_check check (public.bond_types_ok(types));

commit;
