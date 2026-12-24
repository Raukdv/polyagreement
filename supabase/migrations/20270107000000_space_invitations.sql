-- PolyAgreement: space invitations. Nobody joins a space without accepting.
-- Run in the Supabase SQL Editor after 20270106000000_agreement_visibility.sql,
-- BEFORE deploying the app code that uses it (this drops add_space_member).
--
-- Rules:
--   * Any member of a space can invite, in two ways. Both expire after 7 days.
--       - By email: the answer is always the same, whether or not an account
--         exists, so nobody learns who is registered. Whoever signs in with
--         that email (confirmed) sees the invitation in the app, also if they
--         create the account later. No email is sent.
--       - With a link: single use. Only a SHA-256 hash of the token is stored;
--         the token itself is returned once, to the person who creates it.
--   * The person invited accepts or declines. Accepting is the only way to
--     become a member (add_space_member, the direct add, is dropped).
--   * The inviter sees their own invitations, the space owner sees all of the
--     space, and either can cancel a pending one. People invited never read
--     the table: they use the functions below, which return only what they
--     need (space name, who invites, dates).
--   * Leaving a space (or being removed) cancels the pending invitations
--     that person sent.
--   * Limits against abuse: 30 active pending invitations per space and 30
--     new invitations per person per 24 hours.
--   * Notices: invitation_accepted (to the inviter and the space owner),
--     invitation_declined (to the inviter; for email invitations the detail is
--     the email they typed, links say "someone").

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table public.space_invitations (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  invited_by uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('email', 'link')),
  invitee_email text check (
    invitee_email is null
    or (char_length(invitee_email) between 3 and 254 and invitee_email = lower(invitee_email))
  ),
  token_hash text unique check (token_hash is null or token_hash ~ '^[0-9a-f]{64}$'),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  responded_by uuid references public.profiles (id) on delete set null,
  responded_at timestamptz,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now(),
  constraint space_invitations_kind_fields check (
    (kind = 'email' and invitee_email is not null and token_hash is null)
    or (kind = 'link' and invitee_email is null and token_hash is not null)
  )
);

create index space_invitations_space_idx on public.space_invitations (space_id);
create index space_invitations_invited_by_idx on public.space_invitations (invited_by, created_at);
create index space_invitations_responded_by_idx on public.space_invitations (responded_by);
create index space_invitations_pending_email_idx on public.space_invitations (invitee_email)
  where status = 'pending';
-- One pending email invitation per space and address (expired ones are renewed in place).
create unique index space_invitations_one_pending_email on public.space_invitations (space_id, invitee_email)
  where status = 'pending' and kind = 'email';

alter table public.space_invitations enable row level security;

-- Read only, and never the token hash. All writes go through the functions below.
revoke all on table public.space_invitations from anon, authenticated;
grant select (id, space_id, invited_by, kind, invitee_email, status, responded_at, expires_at, created_at)
  on public.space_invitations to authenticated;

create policy "space_invitations_select_inviter_or_owner"
on public.space_invitations for select to authenticated
using (
  (invited_by = (select auth.uid()) and public.is_space_member(space_id))
  or public.is_space_owner(space_id)
);

-- ---------------------------------------------------------------------------
-- Internal helpers
-- ---------------------------------------------------------------------------

-- First and last name, without the email (invitees may not share a space yet).
create or replace function public.invitation_person_name(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), '')
  from public.profiles p
  where p.id = p_user_id;
$$;

-- Checks shared by both ways of inviting. Returns null when the caller may invite.
create or replace function public.invitation_guard(p_space_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    return 'not_authenticated';
  end if;

  if not exists (
    select 1 from public.space_members m where m.space_id = p_space_id and m.user_id = v_uid
  ) then
    return 'not_member';
  end if;

  -- Housekeeping: answered or expired invitations older than 30 days go away.
  delete from public.space_invitations i
  where i.space_id = p_space_id
    and (i.status <> 'pending' or i.expires_at < now())
    and i.created_at < now() - interval '30 days';

  if (
    select count(*) from public.space_invitations i
    where i.space_id = p_space_id and i.status = 'pending' and i.expires_at > now()
  ) >= 30 then
    return 'too_many_pending';
  end if;

  if (
    select count(*) from public.space_invitations i
    where i.invited_by = v_uid and i.created_at > now() - interval '24 hours'
  ) >= 30 then
    return 'rate_limited';
  end if;

  return null;
end;
$$;

-- The caller's email, only when confirmed (an unconfirmed address proves nothing).
create or replace function public.invitation_confirmed_email()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select lower(u.email)
  from auth.users u
  where u.id = (select auth.uid()) and u.email_confirmed_at is not null;
$$;

-- Accepted: the inviter and the space owner hear about it (once each).
create or replace function public.notify_invitation_accepted(p_space_id uuid, p_invited_by uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  select s.owner_id into v_owner from public.spaces s where s.id = p_space_id;
  perform public.notify(p_invited_by, 'invitation_accepted', p_space_id, null, (select auth.uid()));
  if v_owner is distinct from p_invited_by then
    perform public.notify(v_owner, 'invitation_accepted', p_space_id, null, (select auth.uid()));
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Inviting (members)
-- ---------------------------------------------------------------------------

-- Same answer ('invited') whether or not the address has an account.
create or replace function public.invite_to_space_by_email(p_space_id uuid, p_email text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text := lower(trim(coalesce(p_email, '')));
  v_guard text;
  v_existing public.space_invitations;
begin
  v_guard := public.invitation_guard(p_space_id);
  if v_guard is not null then
    return v_guard;
  end if;

  if char_length(v_email) not between 3 and 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    return 'invalid';
  end if;

  if v_email = (select lower(u.email) from auth.users u where u.id = v_uid) then
    return 'self';
  end if;

  -- Members already see each other's profiles, so this reveals nothing new.
  if exists (
    select 1
    from public.space_members m
    join public.profiles p on p.id = m.user_id
    where m.space_id = p_space_id and lower(p.email) = v_email
  ) then
    return 'already_member';
  end if;

  select * into v_existing
  from public.space_invitations i
  where i.space_id = p_space_id and i.kind = 'email' and i.invitee_email = v_email and i.status = 'pending'
  for update;

  if found then
    if v_existing.expires_at > now() then
      return 'already_invited';
    end if;
    -- Expired: renew it for the new inviter.
    update public.space_invitations
    set invited_by = v_uid, created_at = now(), expires_at = now() + interval '7 days'
    where id = v_existing.id;
    return 'invited';
  end if;

  insert into public.space_invitations (space_id, invited_by, kind, invitee_email)
  values (p_space_id, v_uid, 'email', v_email);
  return 'invited';
end;
$$;

-- Returns the raw token once: {status, token, expires_at}. Only its hash is stored.
create or replace function public.create_space_invite_link(p_space_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_guard text;
  -- gen_random_uuid() uses a cryptographically strong source: 2 x 122 random bits.
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_expires timestamptz := now() + interval '7 days';
begin
  v_guard := public.invitation_guard(p_space_id);
  if v_guard is not null then
    return jsonb_build_object('status', v_guard);
  end if;

  insert into public.space_invitations (space_id, invited_by, kind, token_hash, expires_at)
  values (
    p_space_id,
    (select auth.uid()),
    'link',
    encode(sha256(convert_to(v_token, 'UTF8')), 'hex'),
    v_expires
  );

  return jsonb_build_object('status', 'created', 'token', v_token, 'expires_at', v_expires);
end;
$$;

-- The inviter (still a member) or the space owner cancels a pending invitation.
create or replace function public.cancel_space_invitation(p_invitation_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    return 'not_authenticated';
  end if;

  update public.space_invitations i
  set status = 'cancelled', responded_at = now()
  where i.id = p_invitation_id
    and i.status = 'pending'
    and (
      (i.invited_by = v_uid and exists (
        select 1 from public.space_members m where m.space_id = i.space_id and m.user_id = v_uid
      ))
      or exists (select 1 from public.spaces s where s.id = i.space_id and s.owner_id = v_uid)
    );

  return case when found then 'cancelled' else 'not_found' end;
end;
$$;

-- ---------------------------------------------------------------------------
-- Answering (people invited)
-- ---------------------------------------------------------------------------

-- Pending, unexpired email invitations for the caller's confirmed address.
create or replace function public.my_space_invitations()
returns table (
  id uuid,
  space_id uuid,
  space_name text,
  space_kind text,
  inviter_name text,
  created_at timestamptz,
  expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, s.id, s.name, s.kind, public.invitation_person_name(i.invited_by), i.created_at, i.expires_at
  from public.space_invitations i
  join public.spaces s on s.id = i.space_id
  where i.kind = 'email'
    and i.status = 'pending'
    and i.expires_at > now()
    and i.invitee_email = public.invitation_confirmed_email()
    and not exists (
      select 1 from public.space_members m where m.space_id = i.space_id and m.user_id = (select auth.uid())
    )
  order by i.created_at desc
  limit 50;
$$;

-- Accept or decline an email invitation: {status, space_id}.
create or replace function public.respond_space_invitation(p_invitation_id uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text := public.invitation_confirmed_email();
  v_inv public.space_invitations;
begin
  if v_uid is null then
    return jsonb_build_object('status', 'not_authenticated');
  end if;

  select * into v_inv
  from public.space_invitations i
  where i.id = p_invitation_id and i.kind = 'email' and i.invitee_email = v_email
  for update;

  if not found or v_inv.status <> 'pending' then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_inv.expires_at <= now() then
    return jsonb_build_object('status', 'expired');
  end if;

  update public.space_invitations
  set status = case when p_accept then 'accepted' else 'declined' end,
      responded_by = v_uid,
      responded_at = now()
  where id = v_inv.id;

  if p_accept then
    insert into public.space_members (space_id, user_id, role)
    values (v_inv.space_id, v_uid, 'member')
    on conflict (space_id, user_id) do nothing;
    perform public.notify_invitation_accepted(v_inv.space_id, v_inv.invited_by);
    return jsonb_build_object('status', 'accepted', 'space_id', v_inv.space_id);
  end if;

  perform public.notify(v_inv.invited_by, 'invitation_declined', v_inv.space_id, null, v_uid, v_inv.invitee_email);
  return jsonb_build_object('status', 'declined');
end;
$$;

-- What a link leads to, for the page that shows it. The space name and the
-- inviter are only shown while the link is still usable.
create or replace function public.get_space_invite_link(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_inv public.space_invitations;
begin
  if v_uid is null then
    return jsonb_build_object('status', 'not_authenticated');
  end if;
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('status', 'not_found');
  end if;

  select * into v_inv
  from public.space_invitations i
  where i.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if exists (select 1 from public.space_members m where m.space_id = v_inv.space_id and m.user_id = v_uid) then
    return jsonb_build_object('status', 'already_member', 'space_id', v_inv.space_id);
  end if;
  if v_inv.status <> 'pending' then
    return jsonb_build_object('status', case when v_inv.status = 'cancelled' then 'cancelled' else 'used' end);
  end if;
  if v_inv.expires_at <= now() then
    return jsonb_build_object('status', 'expired');
  end if;

  return jsonb_build_object(
    'status', 'valid',
    'space_name', (select s.name from public.spaces s where s.id = v_inv.space_id),
    'space_kind', (select s.kind from public.spaces s where s.id = v_inv.space_id),
    'inviter_name', public.invitation_person_name(v_inv.invited_by),
    'expires_at', v_inv.expires_at
  );
end;
$$;

-- Accept or decline through a link: {status, space_id}. Single use either way.
create or replace function public.respond_space_invite_link(p_token text, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_inv public.space_invitations;
begin
  if v_uid is null then
    return jsonb_build_object('status', 'not_authenticated');
  end if;
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('status', 'not_found');
  end if;

  select * into v_inv
  from public.space_invitations i
  where i.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
  for update;

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  -- Already inside: the link stays unused for someone else.
  if exists (select 1 from public.space_members m where m.space_id = v_inv.space_id and m.user_id = v_uid) then
    return jsonb_build_object('status', 'already_member', 'space_id', v_inv.space_id);
  end if;
  if v_inv.status <> 'pending' then
    return jsonb_build_object('status', case when v_inv.status = 'cancelled' then 'cancelled' else 'used' end);
  end if;
  if v_inv.expires_at <= now() then
    return jsonb_build_object('status', 'expired');
  end if;

  update public.space_invitations
  set status = case when p_accept then 'accepted' else 'declined' end,
      responded_by = v_uid,
      responded_at = now()
  where id = v_inv.id;

  if p_accept then
    insert into public.space_members (space_id, user_id, role)
    values (v_inv.space_id, v_uid, 'member')
    on conflict (space_id, user_id) do nothing;
    perform public.notify_invitation_accepted(v_inv.space_id, v_inv.invited_by);
    return jsonb_build_object('status', 'accepted', 'space_id', v_inv.space_id);
  end if;

  perform public.notify(v_inv.invited_by, 'invitation_declined', v_inv.space_id, null, v_uid, null);
  return jsonb_build_object('status', 'declined');
end;
$$;

-- ---------------------------------------------------------------------------
-- Leaving a space cancels the invitations that person sent
-- ---------------------------------------------------------------------------

create or replace function public.cancel_invitations_of_leaving_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Space or account being deleted: their invitations go away in the same
  -- cascade, so touching them here would clash with it.
  if not exists (select 1 from public.spaces s where s.id = old.space_id)
     or not exists (select 1 from public.profiles p where p.id = old.user_id) then
    return old;
  end if;

  update public.space_invitations i
  set status = 'cancelled', responded_at = now()
  where i.space_id = old.space_id and i.invited_by = old.user_id and i.status = 'pending';
  return old;
end;
$$;

create trigger space_members_cancel_invitations
after delete on public.space_members
for each row execute function public.cancel_invitations_of_leaving_member();

-- ---------------------------------------------------------------------------
-- No more direct adds
-- ---------------------------------------------------------------------------

drop function if exists public.add_space_member(uuid, text);

-- ---------------------------------------------------------------------------
-- Notification types
-- ---------------------------------------------------------------------------

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type in (
  'space_added', 'agreement_added', 'base_added', 'note_added',
  'negotiation_requested', 'negotiation_accepted', 'negotiation_rejected',
  'reminder', 'bond_updated', 'agreement_linked',
  'participant_added', 'participant_left', 'participant_removed',
  'agreement_updated', 'agreement_deleted', 'note_deleted',
  'externals_changed', 'values_changed', 'negotiation_withdrawn',
  'invitation_accepted', 'invitation_declined'
));

-- ---------------------------------------------------------------------------
-- Function privileges
-- ---------------------------------------------------------------------------

revoke execute on function public.invitation_person_name(uuid) from public, anon, authenticated;
revoke execute on function public.invitation_guard(uuid) from public, anon, authenticated;
revoke execute on function public.invitation_confirmed_email() from public, anon, authenticated;
revoke execute on function public.notify_invitation_accepted(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.cancel_invitations_of_leaving_member() from public, anon, authenticated;

revoke execute on function public.invite_to_space_by_email(uuid, text) from public, anon;
revoke execute on function public.create_space_invite_link(uuid) from public, anon;
revoke execute on function public.cancel_space_invitation(uuid) from public, anon;
revoke execute on function public.my_space_invitations() from public, anon;
revoke execute on function public.respond_space_invitation(uuid, boolean) from public, anon;
revoke execute on function public.get_space_invite_link(text) from public, anon;
revoke execute on function public.respond_space_invite_link(text, boolean) from public, anon;

grant execute on function public.invite_to_space_by_email(uuid, text) to authenticated;
grant execute on function public.create_space_invite_link(uuid) to authenticated;
grant execute on function public.cancel_space_invitation(uuid) to authenticated;
grant execute on function public.my_space_invitations() to authenticated;
grant execute on function public.respond_space_invitation(uuid, boolean) to authenticated;
grant execute on function public.get_space_invite_link(text) to authenticated;
grant execute on function public.respond_space_invite_link(text, boolean) to authenticated;
