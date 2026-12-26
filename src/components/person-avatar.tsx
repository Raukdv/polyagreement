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

/** Tile background, as in the app icon (class names in full for Tailwind). */
export const AVATAR_TILE: Record<RainbowHue, string> = {
  red: "bg-rb-red-200",
  orange: "bg-rb-orange-200",
  yellow: "bg-rb-yellow-200",
  green: "bg-rb-green-200",
  teal: "bg-rb-teal-200",
  blue: "bg-rb-blue-200",
  violet: "bg-rb-violet-200",
};

/**
 * An avatar drawn like the app icon: rounded square in a pastel tone with
 * the animal in a black line. Decorative: the name is always next to it.
 * Size it with a `size-*` class.
 */
export function AvatarTile({ look, self, className }: { look: AvatarLook; self?: boolean; className?: string }) {
  const Icon = ANIMAL_ICONS[look.animal];
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[23%] border border-black/6 text-neutral-950",
        AVATAR_TILE[look.hue],
        self && "ring-2 ring-ring ring-offset-1 ring-offset-background",
        className,
      )}
    >
      <Icon className="size-[58%]" strokeWidth={2} />
    </span>
  );
}

/** A person's avatar: the one they chose, or the one derived from their id. */
export function PersonAvatar({
  userId,
  avatar,
  self,
  className,
}: {
  userId: string;
  avatar?: string | null;
  self?: boolean;
  className?: string;
}) {
  return <AvatarTile look={personLook(userId, avatar)} self={self} className={className} />;
}
