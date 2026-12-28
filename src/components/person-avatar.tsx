import {
  Bird,
  Bug,
  Cat,
  Dog,
  Duck,
  Fish,
  Panda,
  Rabbit,
  Rat,
  Shrimp,
  Snail,
  Squirrel,
  Turtle,
  Worm,
  type LucideIcon,
} from "lucide-react";
import { personLook, type AvatarAnimal, type AvatarLook } from "@/lib/avatars";
import { photoUrl } from "@/lib/photos";
import type { RainbowHue } from "@/lib/rainbow";
import { cn } from "@/lib/utils";

export const ANIMAL_ICONS: Record<AvatarAnimal, LucideIcon> = {
  cat: Cat,
  dog: Dog,
  rabbit: Rabbit,
  panda: Panda,
  squirrel: Squirrel,
  bird: Bird,
  duck: Duck,
  turtle: Turtle,
  fish: Fish,
  snail: Snail,
  shrimp: Shrimp,
  bug: Bug,
  worm: Worm,
  rat: Rat,
};

/** Tile background, as in the app icon, the same in both themes (class names in full for Tailwind). */
export const AVATAR_TILE: Record<RainbowHue, string> = {
  red: "bg-av-red",
  orange: "bg-av-orange",
  yellow: "bg-av-yellow",
  green: "bg-av-green",
  teal: "bg-av-teal",
  blue: "bg-av-blue",
  violet: "bg-av-violet",
};

/**
 * An avatar drawn like the app icon: rounded square in a pastel tone with
 * the animal in a black line, or the person's photo in the same square.
 * Decorative: the name is always next to it. Size it with a `size-*` class.
 */
export function AvatarTile({
  look,
  photo,
  self,
  className,
}: {
  look: AvatarLook;
  /** Path of their photo in the avatars bucket (see lib/photos). */
  photo?: string | null;
  self?: boolean;
  className?: string;
}) {
  const Icon = ANIMAL_ICONS[look.animal];
  const src = photoUrl(photo);
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[23%] border border-black/6 text-neutral-950",
        AVATAR_TILE[look.hue],
        self && "ring-2 ring-ring ring-offset-1 ring-offset-background",
        className,
      )}
    >
      {src ? (
        // A small file already sized on upload: no image optimization needed.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="size-full object-cover" />
      ) : (
        <Icon className="size-[58%]" strokeWidth={2} />
      )}
    </span>
  );
}

/** A person's avatar: their photo, the animal they chose, or the one derived from their id. */
export function PersonAvatar({
  userId,
  avatar,
  photo,
  self,
  className,
}: {
  userId: string;
  avatar?: string | null;
  photo?: string | null;
  self?: boolean;
  className?: string;
}) {
  return <AvatarTile look={personLook(userId, avatar)} photo={photo} self={self} className={className} />;
}
