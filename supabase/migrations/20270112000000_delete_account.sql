-- ---------------------------------------------------------------------------
-- Delete my account
--
-- A signed-in person deletes their own account from Profile.
--
-- * Spaces they created that have other members pass to the member who
--   joined first; spaces where they are alone are deleted.
-- * Everything they wrote (agreements, notes, proposals, votes) is deleted
--   everywhere, and they leave every agreement and space.
-- * Then the auth user is deleted, which cascades to the profile and the rest.
--
-- The explicit deletes run while the profile still exists: some delete
-- triggers write notices that point at the person (for example "left the
-- agreement"), and inside the cascade from auth.users those inserts would
-- reference a profile that is already gone. Done here first, the notices are
-- valid and their actor becomes null when the profile goes.
-- ---------------------------------------------------------------------------

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_space uuid;
  v_heir uuid;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  for v_space in
    select s.id from public.spaces s where s.owner_id = v_uid order by s.created_at for update
  loop
    select m.user_id into v_heir
    from public.space_members m
    where m.space_id = v_space and m.user_id <> v_uid
    order by m.created_at, m.user_id
    limit 1;

    if v_heir is null then
      delete from public.spaces s where s.id = v_space;
    else
      update public.spaces s set owner_id = v_heir where s.id = v_space;
      update public.space_members m set role = 'owner'
      where m.space_id = v_space and m.user_id = v_heir;
      update public.space_members m set role = 'member'
      where m.space_id = v_space and m.user_id = v_uid;
    end if;
  end loop;

  delete from public.agreements a where a.author_id = v_uid;
  delete from public.agreement_participants p where p.user_id = v_uid;
  delete from public.agreement_notes n where n.author_id = v_uid;

  delete from auth.users u where u.id = v_uid;
end;
$$;

comment on function public.delete_my_account() is
  'Deletes the caller''s account: shared spaces pass to the earliest other member, solo spaces and everything the caller wrote are deleted.';

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
