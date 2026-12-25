-- ---------------------------------------------------------------------------
-- Consent: 18+, terms, privacy policy and sensitive data
--
-- People confirm they are 18 or older, accept the terms and the privacy
-- policy, and give explicit consent to store what they write (which can
-- include their sex life or health). Stored on the profile with the version
-- of the texts they accepted, so a later change of the texts can ask again.
--
-- * Email sign-up: the form checkbox sends consent_version in the user
--   metadata; handle_new_user copies it here with the time.
-- * "Continue with Google" and accounts created before this: no consent
--   yet; the app asks once on /consent and saves it from the server.
-- * consented_at is always the database's own time: a trigger sets it when
--   consent_version changes and ignores any value sent by the client.
-- ---------------------------------------------------------------------------

begin;

alter table public.profiles
  add column consent_version text check (consent_version is null or char_length(consent_version) between 1 and 20),
  add column consented_at timestamptz;

comment on column public.profiles.consent_version is
  'Version of the terms and privacy policy the person accepted (null: not yet).';
comment on column public.profiles.consented_at is
  'When the person accepted consent_version.';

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
  v_consent text := left(nullif(trim(v_meta ->> 'consent_version'), ''), 20);
begin
  if v_first is null and v_full is not null then
    v_first := (regexp_split_to_array(v_full, '\s+'))[1];
    v_last := coalesce(v_last, nullif(trim(substr(v_full, char_length(v_first) + 1)), ''));
  end if;

  insert into public.profiles (id, email, first_name, last_name, preferred_language, consent_version, consented_at)
  values (
    new.id,
    new.email,
    left(v_first, 80),
    left(v_last, 80),
    case when v_lang in ('es', 'en') then v_lang else 'es' end,
    v_consent,
    case when v_consent is not null then now() end
  );
  return new;
end;
$$;

create or replace function public.profiles_stamp_consent()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.consent_version is distinct from old.consent_version then
    new.consented_at := case when new.consent_version is null then null else now() end;
  else
    new.consented_at := old.consented_at;
  end if;
  return new;
end;
$$;

comment on function public.profiles_stamp_consent() is
  'Keeps profiles.consented_at as the server time of the last change of consent_version.';

create trigger profiles_stamp_consent
before update on public.profiles
for each row execute function public.profiles_stamp_consent();

comment on function public.handle_new_user() is
  'Creates the profile of a new auth user: names from the sign-up metadata, or from the provider''s full name (Google), and the consent given in the sign-up form.';

commit;
