-- Agreement visibility and interaction notifications.
--
-- 1. Each negotiable, non-negotiable or boundary is visible to the whole
--    space (default) or only to the people involved (author + participants).
--    Principles are always for the whole space. A restricted agreement is
--    hidden even from the space owner when they are not involved, and only
--    its author decides who is involved.
-- 2. New notifications: someone leaves, is added or is removed; the author
--    edits; the space owner deletes your agreement or note; someone changes
--    «affects» or the values of your agreement; a proposal is withdrawn.
--    Every notification only goes to people who can see what it is about.

-- ---------------------------------------------------------------------------
-- Column
-- ---------------------------------------------------------------------------

alter table public.agreements
  add column visibility text not null default 'space'
  constraint agreements_visibility_check check (visibility in ('space', 'involved'));

alter table public.agreements
  add constraint agreements_principles_whole_space check (category <> 'base' or visibility = 'space');

-- Moving an agreement to principles opens it to the whole space.
create or replace function public.normalize_agreement_visibility()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.category = 'base' then
    new.visibility := 'space';
  end if;
  return new;
end;
$$;

create trigger agreements_normalize_visibility
before insert or update on public.agreements
for each row execute function public.normalize_agreement_visibility();

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Internal: can this person see this agreement? (member of its space and
-- the agreement is for the whole space or they are involved in it)
create or replace function public.user_can_see_agreement(p_user_id uuid, p_agreement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.agreements a
    join public.space_members m on m.space_id = a.space_id and m.user_id = p_user_id
    where a.id = p_agreement_id
      and (
        a.visibility = 'space'
        or a.author_id = p_user_id
        or exists (
          select 1 from public.agreement_participants p
          where p.agreement_id = a.id and p.user_id = p_user_id
        )
      )
  );
$$;

create or replace function public.can_see_agreement(p_agreement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.user_can_see_agreement((select auth.uid()), p_agreement_id);
$$;

-- The space owner only manages agreements of the whole space.
create or replace function public.can_manage_agreement(p_agreement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.agreements a
    join public.spaces s on s.id = a.space_id
    where a.id = p_agreement_id
      and (
        a.author_id = (select auth.uid())
        or (a.visibility = 'space' and s.owner_id = (select auth.uid()))
      )
  );
$$;

-- Who may involve more people: on a restricted agreement only its author.
create or replace function public.can_add_agreement_people(p_agreement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.agreements a
    join public.spaces s on s.id = a.space_id
    join public.space_members m on m.space_id = a.space_id and m.user_id = (select auth.uid())
    where a.id = p_agreement_id
      and (
        a.author_id = (select auth.uid())
        or (
          a.visibility = 'space'
          and (
            s.owner_id = (select auth.uid())
            or exists (
              select 1 from public.agreement_participants p
              where p.agreement_id = a.id and p.user_id = (select auth.uid())
            )
          )
        )
      )
  );
$$;

create or replace function public.can_link_agreement(p_agreement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.agreements a
    join public.spaces s on s.id = a.space_id
    join public.space_members m on m.space_id = a.space_id and m.user_id = (select auth.uid())
    where a.id = p_agreement_id
      and (
        a.category = 'base'
        or a.author_id = (select auth.uid())
        or (a.visibility = 'space' and s.owner_id = (select auth.uid()))
        or exists (
          select 1 from public.agreement_participants p
          where p.agreement_id = a.id and p.user_id = (select auth.uid())
        )
      )
  );
$$;

-- Display name as the app shows it (never the full email).
create or replace function public.profile_display_name(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''),
    nullif(split_part(p.email, '@', 1), '')
  )
  from public.profiles p
  where p.id = p_user_id;
$$;

-- ---------------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------------

drop policy "agreements_select_members" on public.agreements;
create policy "agreements_select_visible"
on public.agreements for select to authenticated
using (
  public.is_space_member(space_id)
  and (
    visibility = 'space'
    or author_id = (select auth.uid())
    or public.is_agreement_participant(id)
  )
);

drop policy "agreements_delete_author_or_owner" on public.agreements;
create policy "agreements_delete_author_or_owner"
on public.agreements for delete to authenticated
using (
  author_id = (select auth.uid())
  or (visibility = 'space' and public.is_space_owner(space_id))
);

drop policy "agreement_participants_select_members" on public.agreement_participants;
create policy "agreement_participants_select_visible"
on public.agreement_participants for select to authenticated
using (public.can_see_agreement(agreement_id));

drop policy "agreement_participants_insert_involved" on public.agreement_participants;
create policy "agreement_participants_insert_allowed"
on public.agreement_participants for insert to authenticated
with check (public.can_add_agreement_people(agreement_id));

drop policy "agreement_external_people_select_members" on public.agreement_external_people;
create policy "agreement_external_people_select_visible"
on public.agreement_external_people for select to authenticated
using (public.can_see_agreement(agreement_id));

drop policy "agreement_links_select_members" on public.agreement_links;
create policy "agreement_links_select_visible"
on public.agreement_links for select to authenticated
using (
  public.is_space_member(space_id)
  and public.can_see_agreement(from_id)
  and public.can_see_agreement(to_id)
);

drop policy "agreement_links_insert_managers" on public.agreement_links;
create policy "agreement_links_insert_managers"
on public.agreement_links for insert to authenticated
with check (
  created_by = (select auth.uid())
  and public.can_see_agreement(from_id)
  and public.can_see_agreement(to_id)
  and (public.can_link_agreement(from_id) or public.can_link_agreement(to_id))
);

drop policy "agreement_links_delete_managers_or_creator" on public.agreement_links;
create policy "agreement_links_delete_managers_or_creator"
on public.agreement_links for delete to authenticated
using (
  public.is_space_member(space_id)
  and public.can_see_agreement(from_id)
  and public.can_see_agreement(to_id)
  and (
    created_by = (select auth.uid())
    or public.can_link_agreement(from_id)
    or public.can_link_agreement(to_id)
  )
);

drop policy "negotiation_log_select_members" on public.negotiation_log;
create policy "negotiation_log_select_visible"
on public.negotiation_log for select to authenticated
using (public.is_space_member(space_id) and public.can_see_agreement(agreement_id));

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
  'externals_changed', 'values_changed', 'negotiation_withdrawn'
));

-- ---------------------------------------------------------------------------
-- Visibility tightened: drop notices of people who can no longer see it
-- ---------------------------------------------------------------------------

create or replace function public.clear_hidden_agreement_notifications()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.visibility = 'involved' and old.visibility <> 'involved' then
    delete from public.notifications n
    where n.agreement_id = new.id
      and not public.user_can_see_agreement(n.user_id, new.id);
  end if;
  return new;
end;
$$;

create trigger agreements_clear_hidden_notifications
after update of visibility on public.agreements
for each row execute function public.clear_hidden_agreement_notifications();

-- ---------------------------------------------------------------------------
-- Someone added to an agreement: tell the people already in it
-- ---------------------------------------------------------------------------

create or replace function public.notify_participant_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_name text := public.profile_display_name(new.user_id);
begin
  -- People added in the same statement (a new agreement with several
  -- people) are not told about each other.
  for v_user in
    select a.author_id from public.agreements a where a.id = new.agreement_id
    union
    select p.user_id from public.agreement_participants p
    where p.agreement_id = new.agreement_id
      and p.user_id <> new.user_id
      and p.created_at < new.created_at
  loop
    if public.user_can_see_agreement(v_user, new.agreement_id) then
      perform public.notify(v_user, 'participant_added', new.space_id, new.agreement_id, auth.uid(), v_name);
    end if;
  end loop;
  return new;
end;
$$;

create trigger agreement_participants_notify_others
after insert on public.agreement_participants
for each row execute function public.notify_participant_added();

-- ---------------------------------------------------------------------------
-- Someone leaves or is removed from an agreement
-- ---------------------------------------------------------------------------

create or replace function public.notify_participant_gone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
  v_user uuid;
begin
  -- Deleting the agreement or the space also removes participants.
  select a.title into v_title
  from public.agreements a
  join public.spaces s on s.id = a.space_id
  where a.id = old.agreement_id;
  if v_title is null then
    return old;
  end if;

  if old.user_id = auth.uid() then
    -- Left on their own (or left the space): tell the people still in it.
    for v_user in select x from public.agreement_parties(old.agreement_id) x loop
      if public.user_can_see_agreement(v_user, old.agreement_id) then
        perform public.notify(v_user, 'participant_left', old.space_id, old.agreement_id, old.user_id);
      end if;
    end loop;
  elsif exists (
    select 1 from public.space_members m
    where m.space_id = old.space_id and m.user_id = old.user_id
  ) then
    -- Removed by someone else. They may no longer see the agreement, so the
    -- notice carries its title instead of a link.
    perform public.notify(old.user_id, 'participant_removed', old.space_id, null, auth.uid(), v_title);
  end if;
  return old;
end;
$$;

create trigger agreement_participants_notify_gone
after delete on public.agreement_participants
for each row execute function public.notify_participant_gone();

-- ---------------------------------------------------------------------------
-- The author edits an agreement: tell the people involved
-- ---------------------------------------------------------------------------

create or replace function public.notify_agreement_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  if new.title is not distinct from old.title
     and new.description is not distinct from old.description
     and new.category is not distinct from old.category then
    return new;
  end if;
  -- An accepted proposal already sends its own notice.
  if exists (
    select 1 from public.negotiation_requests r
    where r.agreement_id = new.id and r.status = 'accepted' and r.resolved_at = now()
  ) then
    return new;
  end if;

  for v_user in
    select m.user_id from public.space_members m
    where new.category = 'base' and m.space_id = new.space_id
    union
    select p.user_id from public.agreement_participants p
    where new.category <> 'base' and p.agreement_id = new.id
  loop
    if public.user_can_see_agreement(v_user, new.id) then
      perform public.notify(v_user, 'agreement_updated', new.space_id, new.id, auth.uid());
    end if;
  end loop;
  return new;
end;
$$;

create trigger agreements_notify_updated
after update on public.agreements
for each row execute function public.notify_agreement_updated();

-- ---------------------------------------------------------------------------
-- The space owner deletes someone else's agreement or note
-- ---------------------------------------------------------------------------

create or replace function public.notify_agreement_deleted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Deleting the whole space deletes its agreements too: no notice then.
  if old.author_id is null
     or old.author_id = auth.uid()
     or not exists (select 1 from public.spaces s where s.id = old.space_id)
     or not exists (
       select 1 from public.space_members m
       where m.space_id = old.space_id and m.user_id = old.author_id
     ) then
    return old;
  end if;
  perform public.notify(old.author_id, 'agreement_deleted', old.space_id, null, auth.uid(), old.title);
  return old;
end;
$$;

create trigger agreements_notify_deleted
after delete on public.agreements
for each row execute function public.notify_agreement_deleted();

create or replace function public.notify_note_deleted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.is_private
     or old.author_id is null
     or old.author_id = auth.uid()
     or not exists (
       select 1 from public.agreements a
       join public.spaces s on s.id = a.space_id
       where a.id = old.agreement_id
     ) then
    return old;
  end if;
  if public.user_can_see_agreement(old.author_id, old.agreement_id) then
    perform public.notify(old.author_id, 'note_deleted', old.space_id, old.agreement_id, auth.uid());
  end if;
  return old;
end;
$$;

create trigger agreement_notes_notify_deleted
after delete on public.agreement_notes
for each row execute function public.notify_note_deleted();

-- ---------------------------------------------------------------------------
-- Someone changes «affects» or the values of your agreement
-- ---------------------------------------------------------------------------

create or replace function public.notify_agreement_author_of_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agreement uuid;
  v_space uuid;
  v_author uuid;
begin
  if tg_op = 'DELETE' then
    v_agreement := old.agreement_id;
    v_space := old.space_id;
  else
    v_agreement := new.agreement_id;
    v_space := new.space_id;
  end if;

  -- The agreement (or its space) is being deleted: nothing to tell.
  select a.author_id into v_author
  from public.agreements a
  join public.spaces s on s.id = a.space_id
  where a.id = v_agreement;

  if v_author is not null and public.user_can_see_agreement(v_author, v_agreement) then
    perform public.notify(v_author, tg_argv[0], v_space, v_agreement, auth.uid());
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger agreement_external_people_notify_author
after insert or delete on public.agreement_external_people
for each row execute function public.notify_agreement_author_of_change('externals_changed');

create trigger agreement_value_tags_notify_author
after insert or delete on public.agreement_value_tags
for each row execute function public.notify_agreement_author_of_change('values_changed');

-- ---------------------------------------------------------------------------
-- A proposal is withdrawn (its proposer left the agreement)
-- ---------------------------------------------------------------------------

create or replace function public.notify_negotiation_withdrawn()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  if new.status = 'withdrawn' and old.status = 'open' then
    for v_user in select x from public.agreement_parties(new.agreement_id) x loop
      if public.user_can_see_agreement(v_user, new.agreement_id) then
        perform public.notify(v_user, 'negotiation_withdrawn', new.space_id, new.agreement_id, new.proposer_id);
      end if;
    end loop;
  end if;
  return new;
end;
$$;

create trigger negotiation_requests_notify_withdrawn
after update of status on public.negotiation_requests
for each row execute function public.notify_negotiation_withdrawn();

-- ---------------------------------------------------------------------------
-- Linked agreements: only tell authors who can see both ends
-- ---------------------------------------------------------------------------

create or replace function public.notify_agreement_linked()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  for r in
    select distinct on (a.author_id) a.author_id, a.id
    from public.agreements a
    join public.space_members m on m.space_id = a.space_id and m.user_id = a.author_id
    where a.id in (new.from_id, new.to_id) and a.author_id is not null
    order by a.author_id, a.id
  loop
    if public.user_can_see_agreement(r.author_id, new.from_id)
       and public.user_can_see_agreement(r.author_id, new.to_id) then
      perform public.notify(r.author_id, 'agreement_linked', new.space_id, r.id, new.created_by);
    end if;
  end loop;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke execute on function public.user_can_see_agreement(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.profile_display_name(uuid) from public, anon, authenticated;
revoke execute on function public.normalize_agreement_visibility() from public, anon, authenticated;
revoke execute on function public.clear_hidden_agreement_notifications() from public, anon, authenticated;
revoke execute on function public.notify_participant_added() from public, anon, authenticated;
revoke execute on function public.notify_participant_gone() from public, anon, authenticated;
revoke execute on function public.notify_agreement_updated() from public, anon, authenticated;
revoke execute on function public.notify_agreement_deleted() from public, anon, authenticated;
revoke execute on function public.notify_note_deleted() from public, anon, authenticated;
revoke execute on function public.notify_agreement_author_of_change() from public, anon, authenticated;
revoke execute on function public.notify_negotiation_withdrawn() from public, anon, authenticated;
revoke execute on function public.notify_agreement_linked() from public, anon, authenticated;

revoke execute on function public.can_see_agreement(uuid) from public, anon;
revoke execute on function public.can_add_agreement_people(uuid) from public, anon;
revoke execute on function public.can_manage_agreement(uuid) from public, anon;
revoke execute on function public.can_link_agreement(uuid) from public, anon;
grant execute on function public.can_see_agreement(uuid) to authenticated;
grant execute on function public.can_add_agreement_people(uuid) to authenticated;
grant execute on function public.can_manage_agreement(uuid) to authenticated;
grant execute on function public.can_link_agreement(uuid) to authenticated;
