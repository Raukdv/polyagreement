-- ---------------------------------------------------------------------------
-- Does the signed-in account have a password?
--
-- People who signed up with Google have none. Profile then offers "Create a
-- password" (after a recent Google sign-in) instead of "Change password",
-- and asks for one before changing the email. The password hash lives in
-- auth.users, which the app cannot read, so this only answers yes or no for
-- the caller's own account.
-- ---------------------------------------------------------------------------

begin;

create or replace function public.my_account_has_password()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select u.encrypted_password is not null and u.encrypted_password <> ''
       from auth.users u
      where u.id = auth.uid()),
    false
  );
$$;

comment on function public.my_account_has_password() is
  'True when the caller''s account has a password (false for Google-only accounts or when signed out).';

revoke execute on function public.my_account_has_password() from public, anon;
grant execute on function public.my_account_has_password() to authenticated;

commit;
