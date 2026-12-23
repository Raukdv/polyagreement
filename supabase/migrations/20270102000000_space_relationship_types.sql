-- PolyAgreement: relationship types of a space, as tags. Run in the
-- Supabase SQL Editor after 20270101000000_principle_values.sql.
--
--   * relationship_types: keys from a fixed catalog (translated in the
--     app), grouped by space kind but any of them can be used.
--   * custom_relationship_types: free text, up to 3, 1-40 characters each.
--   * At most 5 tags in total. Only the space owner edits them (existing
--     "spaces_update_owner" policy); every member sees them.

alter table public.spaces
  add column relationship_types text[] not null default '{}',
  add column custom_relationship_types text[] not null default '{}';

alter table public.spaces add constraint spaces_relationship_types_check check (
  relationship_types <@ array[
    -- Relationship: monogamy
    'monogamy', 'monogamish',
    -- Relationship: ethical non-monogamy
    'open', 'polyamory', 'hierarchical_poly', 'non_hierarchical_poly', 'kitchen_table_poly',
    'parallel_poly', 'solo_poly', 'polyfidelity', 'relationship_anarchy', 'swinging', 'triad',
    -- Relationship: other bonds
    'friendship', 'friends_with_benefits', 'queerplatonic', 'family', 'coparenting', 'cohabitation',
    -- Professional
    'partnership', 'cofounders', 'employment', 'freelance', 'client_provider', 'collaboration',
    'consulting', 'mentorship', 'team', 'alliance', 'agency', 'volunteering',
    -- Other
    'community', 'association', 'study_group', 'shared_project', 'neighbors', 'care'
  ]::text[]
  and cardinality(custom_relationship_types) <= 3
  and cardinality(relationship_types) + cardinality(custom_relationship_types) <= 5
);

-- Trims, drops empties and duplicates (case-insensitive), checks length.
create or replace function public.normalize_space_relationship_types()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_tag text;
  v_clean text[] := '{}';
begin
  -- Distinct, keeping the order they were chosen in.
  new.relationship_types := array(
    select u.t from unnest(new.relationship_types) with ordinality as u(t, i)
    group by u.t order by min(u.i)
  );

  foreach v_tag in array new.custom_relationship_types loop
    v_tag := regexp_replace(trim(v_tag), '\s+', ' ', 'g');
    continue when v_tag = '';
    if char_length(v_tag) > 40 then
      raise exception 'custom relationship type too long' using errcode = '22023';
    end if;
    if not exists (select 1 from unnest(v_clean) c where lower(c) = lower(v_tag)) then
      v_clean := v_clean || v_tag;
    end if;
  end loop;
  new.custom_relationship_types := v_clean;

  return new;
end;
$$;

create trigger spaces_normalize_relationship_types
before insert or update of relationship_types, custom_relationship_types on public.spaces
for each row execute function public.normalize_space_relationship_types();

revoke execute on function public.normalize_space_relationship_types() from public, anon, authenticated;
