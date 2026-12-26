-- Safe words of a space: a word (or short phrase) and a short detail that the
-- people in the space agree on. Any member adds one; whoever wrote it edits or
-- deletes it, and the space owner can delete it too. Everyone in the space
-- sees them. Negotiable, non-negotiable and limit agreements can be linked to them
-- from "Links"; the agreement history records it.
--
-- Deleting an account deletes the safe words that person wrote (cascade), and
-- deleting a safe word deletes its history events with it (and the word), as
-- with external people. Safe words are never sent to the AI.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.safe_words (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  word text not null constraint safe_words_word_check check (word = trim(word) and char_length(word) between 1 and 60),
  detail text not null constraint safe_words_detail_check check (detail = trim(detail) and char_length(detail) between 1 and 300),
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index safe_words_space_word_key on public.safe_words (space_id, lower(word));

create trigger safe_words_set_updated_at
before update on public.safe_words
for each row execute function public.set_updated_at();

create table public.agreement_safe_words (
  agreement_id uuid not null references public.agreements (id) on delete cascade,
  safe_word_id uuid not null references public.safe_words (id) on delete cascade,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (agreement_id, safe_word_id)
);

create index agreement_safe_words_word_idx on public.agreement_safe_words (safe_word_id);

-- History events of safe words (added to / removed from an agreement).
alter table public.agreement_history
  add column safe_word_id uuid references public.safe_words (id) on delete cascade;

alter table public.agreement_history drop constraint agreement_history_kind_check;
alter table public.agreement_history add constraint agreement_history_kind_check check (kind in (
  'initial', 'created', 'edited', 'negotiated', 'restored',
  'visibility',
  'participant_added', 'participant_removed',
  'external_added', 'external_removed',
  'link_added', 'link_removed',
  'value_added', 'value_removed',
  'confirmed', 'accepted',
  'review_set', 'review_cleared', 'review_due', 'reviewed',
  'safe_word_added', 'safe_word_removed'
));

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type in (
  'space_added', 'agreement_added', 'base_added', 'note_added',
  'negotiation_requested', 'negotiation_accepted', 'negotiation_rejected',
  'reminder', 'bond_updated', 'agreement_linked',
  'participant_added', 'participant_left', 'participant_removed',
  'agreement_updated', 'agreement_deleted', 'note_deleted',
  'externals_changed', 'values_changed', 'negotiation_withdrawn',
  'invitation_accepted', 'invitation_declined',
  'agreement_accepted', 'space_transferred',
  'review_set', 'review_cleared', 'review_due',
  'round_started', 'round_closed',
  'safe_word_added'
));

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- At most 20 per space.
create or replace function public.guard_safe_word()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.spaces s where s.id = new.space_id for update;
  if (select count(*) from public.safe_words w where w.space_id = new.space_id) >= 20 then
    raise exception 'safe_words_full' using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger safe_words_guard
before insert on public.safe_words
for each row execute function public.guard_safe_word();

-- Everyone else in the space hears about a new safe word (without the word).
create or replace function public.notify_safe_word_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  for v_user in select m.user_id from public.space_members m where m.space_id = new.space_id loop
    perform public.notify(v_user, 'safe_word_added', new.space_id, null, new.created_by);
  end loop;
  return new;
end;
$$;

create trigger safe_words_notify_added
after insert on public.safe_words
for each row execute function public.notify_safe_word_added();

-- Only negotiable, non-negotiable and limit agreements (not principles), and a safe
-- word of their own space.
create or replace function public.guard_agreement_safe_word()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agreement public.agreements;
  v_space uuid;
begin
  select * into v_agreement from public.agreements a where a.id = new.agreement_id;
  select w.space_id into v_space from public.safe_words w where w.id = new.safe_word_id;
  if v_agreement.id is null or v_space is null then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if v_agreement.category not in ('negotiable', 'non_negotiable', 'boundary') then
    raise exception 'safe words only go on negotiable, non-negotiable and limit agreements' using errcode = '22023';
  end if;
  if v_space <> v_agreement.space_id then
    raise exception 'the safe word belongs to another space' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger agreement_safe_words_guard
before insert on public.agreement_safe_words
for each row execute function public.guard_agreement_safe_word();

create or replace function public.agreement_history_on_safe_word()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_word text;
begin
  if tg_op = 'INSERT' then
    select w.word into v_word from public.safe_words w where w.id = new.safe_word_id;
    insert into public.agreement_history (agreement_id, actor_id, kind, label, safe_word_id)
    values (new.agreement_id, auth.uid(), 'safe_word_added', v_word, new.safe_word_id);
    return new;
  end if;

  select w.word into v_word from public.safe_words w where w.id = old.safe_word_id;
  -- Skip when the agreement or the safe word itself is being deleted.
  if v_word is null or not exists (select 1 from public.agreements a where a.id = old.agreement_id) then
    return old;
  end if;
  insert into public.agreement_history (agreement_id, actor_id, kind, label, safe_word_id)
  values (old.agreement_id, auth.uid(), 'safe_word_removed', v_word, old.safe_word_id);
  return old;
end;
$$;

create trigger agreement_safe_words_history
after insert or delete on public.agreement_safe_words
for each row execute function public.agreement_history_on_safe_word();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.safe_words enable row level security;
alter table public.agreement_safe_words enable row level security;

create policy "safe_words_select_members"
on public.safe_words for select to authenticated
using (public.is_space_member(space_id));

create policy "safe_words_insert_members"
on public.safe_words for insert to authenticated
with check (created_by = (select auth.uid()) and public.is_space_member(space_id));

create policy "safe_words_update_author"
on public.safe_words for update to authenticated
using (created_by = (select auth.uid()) and public.is_space_member(space_id))
with check (created_by = (select auth.uid()) and public.is_space_member(space_id));

create policy "safe_words_delete_author_or_owner"
on public.safe_words for delete to authenticated
using (
  public.is_space_member(space_id)
  and (created_by = (select auth.uid()) or public.is_space_owner(space_id))
);

create policy "agreement_safe_words_select_visible"
on public.agreement_safe_words for select to authenticated
using (public.can_see_agreement(agreement_id));

create policy "agreement_safe_words_insert_managers"
on public.agreement_safe_words for insert to authenticated
with check (created_by = (select auth.uid()) and public.can_link_agreement(agreement_id));

create policy "agreement_safe_words_delete_managers_or_creator"
on public.agreement_safe_words for delete to authenticated
using (
  public.can_see_agreement(agreement_id)
  and (public.can_link_agreement(agreement_id) or created_by = (select auth.uid()))
);

-- ---------------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------------

revoke all on table public.safe_words, public.agreement_safe_words from anon, authenticated;
grant select, delete on table public.safe_words, public.agreement_safe_words to authenticated;
grant insert (space_id, word, detail) on table public.safe_words to authenticated;
grant update (word, detail) on table public.safe_words to authenticated;
grant insert (agreement_id, safe_word_id) on table public.agreement_safe_words to authenticated;

revoke execute on function public.guard_safe_word() from public, anon, authenticated;
revoke execute on function public.notify_safe_word_added() from public, anon, authenticated;
revoke execute on function public.guard_agreement_safe_word() from public, anon, authenticated;
revoke execute on function public.agreement_history_on_safe_word() from public, anon, authenticated;
