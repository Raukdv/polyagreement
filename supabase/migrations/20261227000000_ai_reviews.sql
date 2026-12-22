-- AI review assistant (Fase 6).
--
-- A person asks for a review of a space they belong to. The server sends only
-- agreement titles and details (never names, emails or notes) to the AI
-- provider and stores the result here, visible only to that person.
--
-- Quota: 5 reviews per person in any rolling 24 hours, plus a global cap of
-- 200 per 24 hours to protect the provider's free tier. A review whose content
-- did not change since the last one is served from this table and costs nothing.
--
-- Rows are written only through start_space_review / finish_space_review
-- (security definer): the client can read its own rows and nothing else.

create table public.space_reviews (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null,
  user_id uuid not null default auth.uid(),
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  lang text not null check (lang in ('es', 'en')),
  status text not null default 'pending' check (status in ('pending', 'done', 'failed')),
  model text check (char_length(model) <= 100),
  result jsonb check (result is null or (jsonb_typeof(result) = 'object' and pg_column_size(result) <= 65536)),
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  -- Must be a member; removed automatically when they leave the space.
  foreign key (space_id, user_id) references public.space_members (space_id, user_id) on delete cascade
);

create index space_reviews_user_created_idx on public.space_reviews (user_id, created_at desc);
create index space_reviews_space_user_idx on public.space_reviews (space_id, user_id, created_at desc);
create index space_reviews_created_idx on public.space_reviews (created_at);

-- Reserves one review for the signed-in person. Raises:
--   P0001 'review_quota'        → 5 used in the last 24 hours (failed ones do not count)
--   P0001 'review_global_quota' → the whole app reached its daily cap
--   42501                       → not a member of the space
create or replace function public.start_space_review(p_space_id uuid, p_content_hash text, p_lang text)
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

  insert into public.space_reviews (space_id, user_id, content_hash, lang)
  values (p_space_id, v_user, p_content_hash, p_lang)
  returning id into v_id;

  return v_id;
end;
$$;

-- Completes a pending review of the signed-in person: with a result it becomes
-- 'done'; with null it becomes 'failed' (and does not count toward the quota).
-- Returns false if the row was not pending, so the caller discards the result.
create or replace function public.finish_space_review(p_review_id uuid, p_model text, p_result jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.space_reviews
     set status = case when p_result is null then 'failed' else 'done' end,
         model = p_model,
         result = p_result,
         finished_at = now()
   where id = p_review_id and user_id = auth.uid() and status = 'pending';
  return found;
end;
$$;

-- Reviews left for the signed-in person in the rolling 24 hours.
create or replace function public.space_reviews_left()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select greatest(0, 5 - count(*))::integer
    from public.space_reviews
   where user_id = auth.uid() and status <> 'failed' and created_at > now() - interval '24 hours';
$$;

-- Keeps the table small: failed rows after a day, everything after 90 days.
create or replace function public.prune_space_reviews()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.space_reviews
   where (status <> 'done' and created_at < now() - interval '1 day')
      or created_at < now() - interval '90 days';
$$;

revoke execute on function public.start_space_review(uuid, text, text) from public, anon;
revoke execute on function public.finish_space_review(uuid, text, jsonb) from public, anon;
revoke execute on function public.space_reviews_left() from public, anon;
revoke execute on function public.prune_space_reviews() from public, anon, authenticated;
grant execute on function public.start_space_review(uuid, text, text) to authenticated;
grant execute on function public.finish_space_review(uuid, text, jsonb) to authenticated;
grant execute on function public.space_reviews_left() to authenticated;

alter table public.space_reviews enable row level security;

revoke all on table public.space_reviews from anon, authenticated;
grant select on table public.space_reviews to authenticated;

create policy "space_reviews_select_own"
  on public.space_reviews for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Daily cleanup, one hour after the reminders job.
select cron.schedule('polyagreement-prune-reviews', '0 14 * * *', $$select public.prune_space_reviews()$$);
