-- PolyAgreement: profile photo from Google. Run in the Supabase SQL Editor
-- after 20270122000000_safe_words.sql.
--
--   * Someone who signs in with Google can pick "Use my Google photo" in
--     Profile. The server downloads it once, small (256 px), and keeps a
--     copy in the "avatars" bucket: other people's browsers never ask
--     Google for anything. The animal avatar stays as the fallback (and in
--     the PDF).
--   * Files live at avatars/<user id>/<random>.<ext>. The bucket is public
--     so <img> works without signed links; the random name makes the link
--     hard to guess, and the app only shows it to space-mates.
--   * Each person writes, lists and deletes only their own folder, with at
--     most 2 files (the current photo and the one replacing it).
--   * profiles.photo_path points to the copy; it can only point inside the
--     person's own folder. Removing the photo or deleting the account
--     deletes the file (through the Storage API, from the app).

-- ---------------------------------------------------------------------------
-- Profile column
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column photo_path text
  constraint profiles_photo_path_check check (
    photo_path is null
    or (
      photo_path ~ '^[0-9a-f-]{36}/[0-9a-f]{32}\.(jpg|png|webp)$'
      and split_part(photo_path, '/', 1) = id::text
    )
  );

comment on column public.profiles.photo_path is
  'Path in the avatars bucket of the copy of the person''s Google photo, or null (the animal avatar is shown).';

-- ---------------------------------------------------------------------------
-- Bucket
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 204800, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Files in the signed-in person's folder. A policy on storage.objects cannot
-- count storage.objects itself (infinite recursion), so this runs as the
-- owner and only ever counts the caller's own folder.
-- ---------------------------------------------------------------------------

create function public.avatars_file_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from storage.objects o
  where o.bucket_id = 'avatars'
    and (storage.foldername(o.name))[1] = (select auth.uid())::text
$$;

revoke all on function public.avatars_file_count() from public, anon;
grant execute on function public.avatars_file_count() to authenticated;

-- ---------------------------------------------------------------------------
-- Policies: only one's own folder. Public reads go through the public URL,
-- which does not use these policies; listing other folders is not possible.
-- ---------------------------------------------------------------------------

create policy "avatars_select_own"
on storage.objects for select to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "avatars_insert_own"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and array_length(storage.foldername(name), 1) = 1
  -- The current photo and its replacement, never more.
  and public.avatars_file_count() < 2
);

create policy "avatars_delete_own"
on storage.objects for delete to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
