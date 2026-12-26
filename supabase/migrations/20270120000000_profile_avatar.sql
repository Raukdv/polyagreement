-- Profile avatar: an animal icon and a rainbow tone the person picks in
-- Profile, stored as "animal:tone" (e.g. "cat:teal"). Null = the app derives
-- one from the user id. Only the key is stored: no images, no uploads.
-- Writes go through the existing grant and the profiles_update_self policy,
-- so each person can only change their own; space-mates read it like the name.

alter table public.profiles
  add column avatar text
  constraint profiles_avatar_check check (
    avatar is null
    or avatar ~ '^(cat|dog|rabbit|panda|squirrel|bird|duck|turtle|fish|snail|shrimp|bug|worm|rat):(red|orange|yellow|green|teal|blue|violet)$'
  );

comment on column public.profiles.avatar is
  'Chosen avatar as animal:tone (see src/lib/avatars.ts). Null = derived from the user id.';
