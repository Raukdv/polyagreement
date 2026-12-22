-- People involved in an agreement can also add other space members to it
-- (before: only its author or the space owner). Removing someone else stays
-- with the author or the space owner; anyone can still remove themselves.
-- No accept step: the person is added, notified, and can leave at any time.

-- Is the signed-in person a participant of this agreement?
-- Security definer: the policy below reads the same table it protects.
create or replace function public.is_agreement_participant(p_agreement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.agreement_participants p
    where p.agreement_id = p_agreement_id and p.user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_agreement_participant(uuid) from public, anon;
grant execute on function public.is_agreement_participant(uuid) to authenticated;

drop policy "agreement_participants_insert_manager" on public.agreement_participants;

create policy "agreement_participants_insert_involved"
on public.agreement_participants for insert to authenticated
with check (public.can_manage_agreement(agreement_id) or public.is_agreement_participant(agreement_id));
