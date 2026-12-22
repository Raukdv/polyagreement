-- "Fix this agreement": an AI correction of one whole agreement, asked from
-- an issue of a space review whose suggestion could not be applied (for
-- example, details too long to send whole in the space review).
--
-- It is stored in space_reviews with kind = 'agreement' and counts toward
-- the same quota (5 per person per 24 hours). The space review stays
-- kind = 'space', so "the latest review" is never one of these.

alter table public.space_reviews
  add column kind text not null default 'space' check (kind in ('space', 'agreement'));

create index space_reviews_kind_idx on public.space_reviews (space_id, user_id, kind, created_at desc);

-- Same checks as before, plus the kind. The old 3-argument version is
-- replaced (a default argument keeps existing calls working).
drop function public.start_space_review(uuid, text, text);

create or replace function public.start_space_review(
  p_space_id uuid,
  p_content_hash text,
  p_lang text,
  p_kind text default 'space'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null or not exists (
    select 1 from public.space_members where space_id = p_space_id and user_id = v_user
  ) then
    raise exception 'not a member of this space' using errcode = '42501';
  end if;

  -- Serialise concurrent requests of the same person so the count is exact.
  perform pg_advisory_xact_lock(hashtextextended('space_review:' || v_user::text, 0));

  -- A pending row older than 5 minutes is a request that died midway.
  update public.space_reviews
     set status = 'failed', finished_at = now()
   where user_id = v_user and status = 'pending' and created_at < now() - interval '5 minutes';

  if (select count(*) from public.space_reviews
       where user_id = v_user and status <> 'failed' and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'review_quota';
  end if;

  if (select count(*) from public.space_reviews
       where status <> 'failed' and created_at > now() - interval '24 hours') >= 200 then
    raise exception 'review_global_quota';
  end if;

  insert into public.space_reviews (space_id, user_id, content_hash, lang, kind)
  values (p_space_id, v_user, p_content_hash, p_lang, p_kind)
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.start_space_review(uuid, text, text, text) from public, anon;
grant execute on function public.start_space_review(uuid, text, text, text) to authenticated;
