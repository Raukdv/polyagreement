import "server-only";
import type { User } from "@supabase/supabase-js";
import { PHOTO_BUCKET, PHOTO_MAX_BYTES } from "@/lib/photos";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/** Google serves profile photos only from these hosts. */
const GOOGLE_PHOTO_HOST = /^lh[3-6]\.googleusercontent\.com$/;
const DOWNLOAD_TIMEOUT_MS = 8000;

/**
 * The person's Google photo, asked for at 256 px and cropped square, or null
 * when the account has no Google sign-in or the link is not a Google photo
 * (the server never fetches anything else).
 */
export function googlePhotoSource(user: User): string | null {
  const identity = user.identities?.find((i) => i.provider === "google");
  const raw = identity?.identity_data?.picture ?? identity?.identity_data?.avatar_url;
  if (typeof raw !== "string") return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  if (!GOOGLE_PHOTO_HOST.test(url.hostname)) return null;
  // Sizes go at the end of the path: "…=s96-c".
  url.pathname = `${url.pathname.replace(/=[a-z0-9-]*$/i, "")}=s256-c`;
  url.search = "";
  url.hash = "";
  return url.toString();
}

export type StoredImage = { bytes: Uint8Array; type: string; ext: "jpg" | "png" | "webp" };

/** Image type from the first bytes, so only real JPEG, PNG or WebP files are stored. */
export function imageKind(bytes: Uint8Array): Omit<StoredImage, "bytes"> | null {
  const at = (i: number) => bytes[i];
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => at(i) === b)) {
    return { type: "image/png", ext: "png" };
  }
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes.length > 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { type: "image/webp", ext: "webp" };
  return null;
}

/** Downloads the photo, stopping past the size limit. Null on any problem. */
export async function downloadPhoto(url: string) {
  let response: Response;
  try {
    response = await fetch(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
  } catch {
    return null;
  }
  if (!response.ok || !response.body) return null;
  if (Number(response.headers.get("content-length") ?? 0) > PHOTO_MAX_BYTES) return null;

  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > PHOTO_MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const kind = imageKind(bytes);
  return kind ? { bytes, ...kind } : null;
}

/** Checks an uploaded file: size and real image type. Null if it is not one we keep. */
export async function readUploadedPhoto(file: FormDataEntryValue | null): Promise<StoredImage | null> {
  if (!(file instanceof File) || file.size === 0 || file.size > PHOTO_MAX_BYTES) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = imageKind(bytes);
  return kind ? { bytes, ...kind } : null;
}

/** A new random name in the person's folder. */
export function newPhotoPath(userId: string, ext: string): string {
  return `${userId}/${crypto.randomUUID().replaceAll("-", "")}.${ext}`;
}

/**
 * Saves `image` as the person's photo under a new name and deletes the
 * previous one. Returns false if anything failed (nothing changes then).
 */
export async function storePhoto(supabase: Client, userId: string, image: StoredImage): Promise<boolean> {
  const { data: profile, error: readError } = await supabase
    .from("profiles")
    .select("photo_path")
    .eq("id", userId)
    .single();
  if (readError) return false;
  const previous = profile.photo_path;

  // Leftovers of an interrupted change would block the upload (2 files at most).
  if (!(await removePhotos(supabase, userId, previous))) return false;

  const path = newPhotoPath(userId, image.ext);
  const bucket = supabase.storage.from(PHOTO_BUCKET);
  const { error: uploadError } = await bucket.upload(path, image.bytes, {
    contentType: image.type,
    // The name never changes content: a new photo gets a new name.
    cacheControl: "31536000",
    upsert: false,
  });
  if (uploadError) return false;

  const { error } = await supabase.from("profiles").update({ photo_path: path }).eq("id", userId);
  if (error) {
    await bucket.remove([path]);
    return false;
  }
  // Best effort: a leftover is cleaned up on the next change or when the account goes.
  if (previous) await bucket.remove([previous]);
  return true;
}

/**
 * Deletes the files in the person's folder except `keep`. Returns false if
 * the folder could not be read or emptied.
 */
export async function removePhotos(supabase: Client, userId: string, keep: string | null = null): Promise<boolean> {
  const bucket = supabase.storage.from(PHOTO_BUCKET);
  const { data, error } = await bucket.list(userId, { limit: 100 });
  if (error) return false;
  const paths = (data ?? []).map((file) => `${userId}/${file.name}`).filter((path) => path !== keep);
  if (paths.length === 0) return true;
  const { error: removeError } = await bucket.remove(paths);
  return !removeError;
}
