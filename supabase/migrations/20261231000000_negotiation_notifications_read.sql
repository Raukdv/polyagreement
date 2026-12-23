-- PolyAgreement: "new proposal" notifications stop being unread once they
-- are dealt with. Run in the Supabase SQL Editor after
-- 20261230000000_fix_reminder_trigger.sql.
--
--   * Voting on a proposal marks the voter's "negotiation_requested"
--     notification for that agreement as read.
--   * When a proposal closes (accepted, rejected or withdrawn), every
--     unread "negotiation_requested" notification for that agreement is
--     marked as read: there is nothing left to answer. The parties still
--     get the "accepted" / "rejected" notification.
--   * One-time cleanup of the ones already left unread.

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create or replace function public.read_negotiation_notice_on_vote()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agreement uuid;
begin
  select r.agreement_id into v_agreement
  from public.negotiation_requests r
  where r.id = new.request_id;

  update public.notifications n
  set read_at = now()
  where n.user_id = new.user_id
    and n.type = 'negotiation_requested'
    and n.agreement_id = v_agreement
    and n.read_at is null;

  return new;
end;
$$;

create trigger negotiation_votes_read_notice
after insert on public.negotiation_votes
for each row execute function public.read_negotiation_notice_on_vote();

create or replace function public.read_negotiation_notices_on_close()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Another request may already be open again (counterproposal): only
  -- clear when none is.
  if not exists (
    select 1 from public.negotiation_requests r
    where r.agreement_id = new.agreement_id and r.status = 'open'
  ) then
    update public.notifications n
    set read_at = now()
    where n.type = 'negotiation_requested'
      and n.agreement_id = new.agreement_id
      and n.read_at is null;
  end if;

  return new;
end;
$$;

create trigger negotiation_requests_read_notices
after update of status on public.negotiation_requests
for each row
when (old.status = 'open' and new.status <> 'open')
execute function public.read_negotiation_notices_on_close();

revoke execute on function public.read_negotiation_notice_on_vote() from public, anon, authenticated;
revoke execute on function public.read_negotiation_notices_on_close() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- One-time cleanup
-- ---------------------------------------------------------------------------

update public.notifications n
set read_at = now()
where n.type = 'negotiation_requested'
  and n.read_at is null
  and not exists (
    select 1 from public.negotiation_requests r
    where r.agreement_id = n.agreement_id and r.status = 'open'
  );
