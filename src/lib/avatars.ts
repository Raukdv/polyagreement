import { RAINBOW_HUES, hueFor, type RainbowHue } from "@/lib/rainbow";

/**
 * Profile avatars: an animal drawn like the app icon (black line on a
 * pastel rainbow tile). The profile stores only the key, e.g. "cat:teal";
 * people who never chose one get an animal and tone derived from their id.
 * Keep this list in step with the profiles.avatar check constraint.
 */
export const AVATAR_ANIMALS = [
  "cat",
  "dog",
  "rabbit",
  "panda",
  "squirrel",
  "bird",
  "duck",
  "turtle",
  "fish",
  "snail",
  "shrimp",
  "bug",
  "worm",
  "rat",
] as const;
export type AvatarAnimal = (typeof AVATAR_ANIMALS)[number];

export type AvatarLook = { animal: AvatarAnimal; hue: RainbowHue };

export function isAvatarAnimal(value: string): value is AvatarAnimal {
  return (AVATAR_ANIMALS as readonly string[]).includes(value);
}

function isHue(value: string): value is RainbowHue {
  return (RAINBOW_HUES as readonly string[]).includes(value);
}

/** "cat:teal" → look; anything else → null. */
export function parseAvatar(value: string | null | undefined): AvatarLook | null {
  if (!value) return null;
  const [animal, hue, extra] = value.split(":");
  if (extra !== undefined || !animal || !hue || !isAvatarAnimal(animal) || !isHue(hue)) return null;
  return { animal, hue };
}

export function avatarKey(look: AvatarLook): string {
  return `${look.animal}:${look.hue}`;
}

/** Animal for people who never chose one: stable, and independent of the tone. */
function defaultAnimal(id: string): AvatarAnimal {
  let hash = 7;
  for (let i = 0; i < id.length; i++) hash = (hash * 131 + id.charCodeAt(i)) | 0;
  return AVATAR_ANIMALS[Math.abs(hash) % AVATAR_ANIMALS.length];
}

/**
 * How a person looks across the app. The tone is also their colour in the
 * map, chips and people lists, so a chosen tone changes it everywhere.
 */
export function personLook(userId: string, avatar?: string | null): AvatarLook {
  return parseAvatar(avatar) ?? { animal: defaultAnimal(userId), hue: hueFor(userId) };
}
