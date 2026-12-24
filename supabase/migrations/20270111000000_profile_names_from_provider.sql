-- Profiles: take the name from the sign-in provider when sign-up sent none.
--
-- Email sign-up sends first_name / last_name in the user metadata. "Continue
-- with Google" sends only full_name / name (Supabase does not pass Google's
-- given and family names), so new Google accounts had no name. Now:
--   * first_name / last_name from the metadata when present (email sign-up);
--   * else given_name / family_name, if a provider ever sends them;
--   * else the full name split at its first space: the first word is the
--     first name and the rest the last name (people can fix it in Profile).
-- Names are cut to 80 characters, the column limit. Existing profiles and
-- the update trigger (handle_user_updated) are unchanged.

begin;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_lang text := v_meta ->> 'preferred_language';
  v_first text := coalesce(nullif(trim(v_meta ->> 'first_name'), ''), nullif(trim(v_meta ->> 'given_name'), ''));
  v_last text := coalesce(nullif(trim(v_meta ->> 'last_name'), ''), nullif(trim(v_meta ->> 'family_name'), ''));
  v_full text := coalesce(nullif(trim(v_meta ->> 'full_name'), ''), nullif(trim(v_meta ->> 'name'), ''));
begin
  if v_first is null and v_full is not null then
    v_first := (regexp_split_to_array(v_full, '\s+'))[1];
    v_last := coalesce(v_last, nullif(trim(substr(v_full, char_length(v_first) + 1)), ''));
  end if;

  insert into public.profiles (id, email, first_name, last_name, preferred_language)
  values (
    new.id,
    new.email,
    left(v_first, 80),
    left(v_last, 80),
    case when v_lang in ('es', 'en') then v_lang else 'es' end
  );
  return new;
end;
$$;

comment on function public.handle_new_user() is
  'Creates the profile of a new auth user: names from the sign-up metadata, or from the provider''s full name (Google).';

commit;
