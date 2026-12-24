-- PolyAgreement: an email invitation goes to the account that had that
-- address when the invitation was made.
-- Run in the Supabase SQL Editor after 20270107000000_space_invitations.sql.
--
-- Why: with "Confirm email" off in Supabase Auth, anyone can sign up with an
-- address they do not own and it counts as confirmed right away. Matching
-- invitations by email when they are read would let that person take an
-- invitation meant for the real owner of the address. Now the account is
-- fixed when inviting, and people without an account are invited with a
-- link instead.
--
-- Unchanged: the inviter gets the same answer whether or not an account
-- exists, and never sees which account (invitee_id is not readable). An
-- invitation to an address without an account simply stays pending until it
-- expires or is cancelled; cancelling and inviting again picks up an account
-- created in the meantime.

alter table public.space_invitations
  add column invitee_id uuid references public.profiles (id) on delete set null;

-- Column-level read grants (20270107) list their columns explicitly, so
-- invitee_id stays unreadable from the API.

alter table public.space_invitations drop constraint space_invitations_kind_fields;
alter table public.space_invitations add constraint space_invitations_kind_fields check (
  (kind = 'email' and invitee_email is not null and token_hash is null)
  or (kind = 'link' and invitee_email is null and invitee_id is null and token_hash is not null)
);

drop index if exists public.space_invitations_pending_email_idx;
create index space_invitations_pending_invitee_idx on public.space_invitations (invitee_id)
  where status = 'pending';

-- ---------------------------------------------------------------------------
-- Inviting: resolve the account now
-- ---------------------------------------------------------------------------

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
  v_invitee uuid;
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

  -- Null when there is no account: the invitation is kept all the same.
  select p.id into v_invitee from public.profiles p where lower(p.email) = v_email limit 1;

  select * into v_existing
  from public.space_invitations i
  where i.space_id = p_space_id and i.kind = 'email' and i.invitee_email = v_email and i.status = 'pending'
  for update;

  if found then
    if v_existing.expires_at > now() then
      return 'already_invited';
    end if;
    -- Expired: renew it for the new inviter (and the current account).
    update public.space_invitations
    set invited_by = v_uid, invitee_id = v_invitee, created_at = now(), expires_at = now() + interval '7 days'
    where id = v_existing.id;
    return 'invited';
  end if;

  insert into public.space_invitations (space_id, invited_by, kind, invitee_email, invitee_id)
  values (p_space_id, v_uid, 'email', v_email, v_invitee);
  return 'invited';
end;
$$;

-- ---------------------------------------------------------------------------
-- Answering: by account, not by email
-- ---------------------------------------------------------------------------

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
    and i.invitee_id = (select auth.uid())
    and not exists (
      select 1 from public.space_members m where m.space_id = i.space_id and m.user_id = (select auth.uid())
    )
  order by i.created_at desc
  limit 50;
$$;

create or replace function public.respond_space_invitation(p_invitation_id uuid, p_accept boolean)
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

  select * into v_inv
  from public.space_invitations i
  where i.id = p_invitation_id and i.kind = 'email' and i.invitee_id = v_uid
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

-- No longer used.
drop function if exists public.invitation_confirmed_email();

-- Same privileges as before (create or replace keeps them; restated for clarity).
revoke execute on function public.invite_to_space_by_email(uuid, text) from public, anon;
revoke execute on function public.my_space_invitations() from public, anon;
revoke execute on function public.respond_space_invitation(uuid, boolean) from public, anon;
grant execute on function public.invite_to_space_by_email(uuid, text) to authenticated;
grant execute on function public.my_space_invitations() to authenticated;
grant execute on function public.respond_space_invitation(uuid, boolean) to authenticated;
