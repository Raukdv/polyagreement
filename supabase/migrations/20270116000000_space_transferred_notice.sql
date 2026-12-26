-- ---------------------------------------------------------------------------
-- Notice to the new owner of a space
--
-- When someone deletes their account, each space they created that has other
-- members passes to the member who joined first (see 20270112000000). That
-- person now gets a notice: "You now manage the space ...".
--
-- The notice is written while the deleting person's profile still exists, so
-- its actor is valid; it becomes null when the profile goes.
-- ---------------------------------------------------------------------------

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type in (
  'space_added', 'agreement_added', 'base_added', 'note_added',
  'negotiation_requested', 'negotiation_accepted', 'negotiation_rejected',
  'reminder', 'bond_updated', 'agreement_linked',
  'participant_added', 'participant_left', 'participant_removed',
  'agreement_updated', 'agreement_deleted', 'note_deleted',
  'externals_changed', 'values_changed', 'negotiation_withdrawn',
  'invitation_accepted', 'invitation_declined',
  'agreement_accepted',
  'space_transferred'
));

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
      perform public.notify(v_heir, 'space_transferred', v_space, null, v_uid);
    end if;
  end loop;

  delete from public.agreements a where a.author_id = v_uid;
  delete from public.agreement_participants p where p.user_id = v_uid;
  delete from public.agreement_notes n where n.author_id = v_uid;

  delete from auth.users u where u.id = v_uid;
end;
$$;

comment on function public.delete_my_account() is
  'Deletes the caller''s account: shared spaces pass to the earliest other member (who gets a notice), solo spaces and everything the caller wrote are deleted.';

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
