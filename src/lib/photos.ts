/**
 * Profile photos: a small copy of a photo the person uploads or of their
 * Google photo, in the public "avatars" bucket, at <user id>/<random>.<ext>
 * (see the profile_photo migration). The random name makes the link hard to
 * guess.
 */
export const PHOTO_BUCKET = "avatars";
/** Same limit as the bucket (bytes). */
export const PHOTO_MAX_BYTES = 200 * 1024;
/** Side of an uploaded photo, in pixels (the browser crops and scales it). */
export const PHOTO_SIZE = 256;

const PHOTO_PATH = /^[0-9a-f-]{36}\/[0-9a-f]{32}\.(jpg|png|webp)$/;

export function isPhotoPath(value: string | null | undefined): value is string {
  return typeof value === "string" && PHOTO_PATH.test(value);
}

/** Public link to a stored photo, or null for anything that is not one of ours. */
export function photoUrl(path: string | null | undefined): string | null {
  if (!isPhotoPath(path)) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base.replace(/\/+$/, "")}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;
}
