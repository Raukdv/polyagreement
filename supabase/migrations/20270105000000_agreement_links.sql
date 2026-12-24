-- PolyAgreement: links between agreements. Run in the Supabase SQL Editor
-- after 20270104000000_external_people.sql.
--
--   * Any two agreements of the same space can be linked, whatever their
--     category, with one of three kinds (read from_id -> to_id):
--       origin      from_id "comes from" to_id    (a boundary comes from a
--                                                  principle or a
--                                                  non-negotiable)
--       conditions  from_id "conditions" to_id     (a boundary conditions a
--                                                  negotiable)
--       related     from_id and to_id are related (no direction)
--   * At most one link per pair, whichever way round.
--   * Whoever manages either agreement creates or removes the link: its
--     author, the space owner or the people involved; principles count for
--     the whole space. Whoever created a link can also remove it.
--   * The authors of the linked agreements still in the space get a
--     notification.
--   * Deleting an agreement deletes its links.

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table public.agreement_links (
  id uuid primary key default gen_random_uuid(),
  -- Filled from the agreements by a trigger.
  space_id uuid not null references public.spaces (id) on delete cascade,
  from_id uuid not null references public.agreements (id) on delete cascade,
  to_id uuid not null references public.agreements (id) on delete cascade,
  kind text not null check (kind in ('origin', 'conditions', 'related')),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);

create unique index agreement_links_pair_key
  on public.agreement_links (least(from_id, to_id), greatest(from_id, to_id));
create index agreement_links_space_idx on public.agreement_links (space_id);
create index agreement_links_from_idx on public.agreement_links (from_id);
create index agreement_links_to_idx on public.agreement_links (to_id);
create index agreement_links_created_by_idx on public.agreement_links (created_by);

-- ---------------------------------------------------------------------------
-- Helpers and triggers
-- ---------------------------------------------------------------------------

-- Can the signed-in person link or unlink this agreement? Space member and
-- (principle, author, space owner or person involved).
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
        or s.owner_id = (select auth.uid())
        or exists (
          select 1 from public.agreement_participants p
          where p.agreement_id = a.id and p.user_id = (select auth.uid())
        )
      )
  );
$$;

revoke execute on function public.can_link_agreement(uuid) from public, anon;
grant execute on function public.can_link_agreement(uuid) to authenticated;

-- Both agreements must exist and share a space; the link takes that space.
create or replace function public.prepare_agreement_link()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_to_space uuid;
begin
  select a.space_id into new.space_id from public.agreements a where a.id = new.from_id;
  select a.space_id into v_to_space from public.agreements a where a.id = new.to_id;
  if new.space_id is null or v_to_space is null then
    raise exception 'agreement not found' using errcode = 'P0002';
  end if;
  if new.space_id <> v_to_space then
    raise exception 'agreements of different spaces' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger agreement_links_prepare
before insert on public.agreement_links
for each row execute function public.prepare_agreement_link();

-- Tell the authors of both agreements (notify() skips the person acting).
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
    where a.id in (new.from_id, new.to_id)
    order by a.author_id, a.id
  loop
    perform public.notify(r.author_id, 'agreement_linked', new.space_id, r.id, new.created_by);
  end loop;
  return new;
end;
$$;

create trigger agreement_links_notify
after insert on public.agreement_links
for each row execute function public.notify_agreement_linked();

revoke execute on function public.prepare_agreement_link() from public, anon, authenticated;
revoke execute on function public.notify_agreement_linked() from public, anon, authenticated;

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (
  type in (
    'space_added', 'agreement_added', 'base_added', 'note_added',
    'negotiation_requested', 'negotiation_accepted', 'negotiation_rejected',
    'reminder', 'bond_updated', 'agreement_linked'
  )
);

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------

revoke all on table public.agreement_links from anon, authenticated;
grant select, delete on table public.agreement_links to authenticated;
grant insert (from_id, to_id, kind) on table public.agreement_links to authenticated;

alter table public.agreement_links enable row level security;

create policy "agreement_links_select_members"
on public.agreement_links for select to authenticated
using (public.is_space_member(space_id));

create policy "agreement_links_insert_managers"
on public.agreement_links for insert to authenticated
with check (
  created_by = (select auth.uid())
  and (public.can_link_agreement(from_id) or public.can_link_agreement(to_id))
);

create policy "agreement_links_delete_managers_or_creator"
on public.agreement_links for delete to authenticated
using (
  public.is_space_member(space_id)
  and (
    created_by = (select auth.uid())
    or public.can_link_agreement(from_id)
    or public.can_link_agreement(to_id)
  )
);
