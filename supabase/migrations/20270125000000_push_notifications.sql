-- PolyAgreement: push notifications (Web Push).
-- Run in the Supabase SQL Editor after 20270124000000_profile_photo.sql.
--
-- How it works:
--   * Each device where someone turns on notices stores its Web Push
--     subscription (endpoint + encryption keys) through
--     save_push_subscription(). One browser = one subscription: if another
--     account used the device before, the subscription moves to the new one.
--   * After every statement that inserts bell notifications, a trigger sends
--     ONE request (pg_net) to the app's /api/push route with the new notices
--     and the subscriptions of their people. The route encrypts and delivers
--     them (web-push; VAPID keys live in Vercel). Only the kind of notice
--     travels: no names of people, spaces or agreements.
--   * Grouped notices (notify() bumping an unread one) are updates, not
--     inserts, so they do not push again.
--   * The route reports dead subscriptions back with forget_push_endpoints().
--   * Secrets in Supabase Vault, never in code or in this file:
--       push_secret  a long random string, the same value as
--                    PUSH_WEBHOOK_SECRET in Vercel (create it once, see below)
--       site_url     already exists (reminder emails)
--     Without push_secret the trigger does nothing.
--
--   select vault.create_secret('<long random string>', 'push_secret');

-- ---------------------------------------------------------------------------
-- Subscriptions
-- ---------------------------------------------------------------------------

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  constraint push_subscriptions_endpoint_check check (endpoint ~ '^https://[^[:space:]]+$' and length(endpoint) <= 1024),
  -- Base64url: 65-byte public key and 16-byte secret.
  constraint push_subscriptions_p256dh_check check (p256dh ~ '^[A-Za-z0-9_-]{86,88}={0,2}$'),
  constraint push_subscriptions_auth_check check (auth ~ '^[A-Za-z0-9_-]{22,24}={0,2}$')
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id, created_at desc);

comment on table public.push_subscriptions is
  'Web Push subscription of each device where the person turned on notices. Written only through save_push_subscription().';

revoke all on table public.push_subscriptions from anon, authenticated;
grant select, delete on table public.push_subscriptions to authenticated;
alter table public.push_subscriptions enable row level security;

create policy "push_subscriptions_select_own"
on public.push_subscriptions for select to authenticated
using (user_id = (select auth.uid()));

create policy "push_subscriptions_delete_own"
on public.push_subscriptions for delete to authenticated
using (user_id = (select auth.uid()));

-- Saves this device's subscription for the signed-in person (at most 10 devices).
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  insert into public.push_subscriptions as s (user_id, endpoint, p256dh, auth)
  values (v_uid, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        created_at = now()
    where (s.user_id, s.p256dh, s.auth) is distinct from (excluded.user_id, excluded.p256dh, excluded.auth);

  delete from public.push_subscriptions s
  where s.id in (
    select x.id from public.push_subscriptions x
    where x.user_id = v_uid
    order by x.created_at desc
    offset 10
  );
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;

-- Called by the /api/push route with the shared secret: removes subscriptions
-- the push service says are gone (the browser dropped them).
create or replace function public.forget_push_endpoints(p_secret text, p_endpoints text[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret text;
  v_count integer;
begin
  select ds.decrypted_secret into v_secret from vault.decrypted_secrets ds where ds.name = 'push_secret';
  if v_secret is null or p_secret is null or p_secret <> v_secret then
    return 0;
  end if;
  if coalesce(cardinality(p_endpoints), 0) = 0 or cardinality(p_endpoints) > 1000 then
    return 0;
  end if;
  delete from public.push_subscriptions s where s.endpoint = any (p_endpoints);
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.forget_push_endpoints(text, text[]) from public;
grant execute on function public.forget_push_endpoints(text, text[]) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- New notices -> one request to /api/push per statement
-- ---------------------------------------------------------------------------

create or replace function public.push_new_notifications()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret text;
  v_site text;
  v_messages jsonb;
begin
  select ds.decrypted_secret into v_secret from vault.decrypted_secrets ds where ds.name = 'push_secret';
  select ds.decrypted_secret into v_site from vault.decrypted_secrets ds where ds.name = 'site_url';
  if v_secret is null or v_site is null then
    return null;
  end if;

  select jsonb_agg(x.message) into v_messages
  from (
    select jsonb_build_object(
      'id', n.id,
      'type', n.type,
      'lang', case when p.preferred_language = 'en' then 'en' else 'es' end,
      'space', n.space_id,
      'agreement', n.agreement_id,
      'category', a.category,
      'trial', (n.type = 'review_set' and coalesce(n.detail, '') like 'trial:%')
               or (n.type = 'review_due' and coalesce(n.detail, '') = 'trial'),
      'subscriptions', (
        select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)
                         order by s.created_at desc)
        from public.push_subscriptions s
        where s.user_id = n.user_id
      )
    ) as message
    from new_notifications n
    left join public.profiles p on p.id = n.user_id
    left join public.agreements a on a.id = n.agreement_id
    where exists (select 1 from public.push_subscriptions s where s.user_id = n.user_id)
    limit 200
  ) x;

  if v_messages is null then
    return null;
  end if;

  perform net.http_post(
    url := rtrim(v_site, '/') || '/api/push',
    body := jsonb_build_object('messages', v_messages),
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || v_secret,
      'Content-Type', 'application/json'
    ),
    timeout_milliseconds := 10000
  );
  return null;
exception when others then
  -- A notice must never fail because of a push.
  return null;
end;
$$;

revoke execute on function public.push_new_notifications() from public, anon, authenticated;

create trigger notifications_push
after insert on public.notifications
referencing new table as new_notifications
for each statement
execute function public.push_new_notifications();
