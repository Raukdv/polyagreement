import { Fence, Handshake, MessagesSquare, ShieldAlert, type LucideIcon } from "lucide-react";
import { RAINBOW, type HueClasses, type RainbowHue } from "@/lib/rainbow";
import type { AgreementCategory } from "@/lib/types";

type CategoryStyle = HueClasses & { icon: LucideIcon; hue: RainbowHue };

/**
 * Each category keeps one fixed hue of the rainbow. Red, yellow, blue and
 * violet are far apart, so the four read as different at a glance. Spaces
 * and people get a stable hue from the whole rainbow (see hueFor).
 */
const CATEGORY_HUES: Record<AgreementCategory, { icon: LucideIcon; hue: RainbowHue }> = {
  base: { icon: Handshake, hue: "blue" },
  negotiable: { icon: MessagesSquare, hue: "yellow" },
  non_negotiable: { icon: ShieldAlert, hue: "red" },
  boundary: { icon: Fence, hue: "violet" },
};

export const CATEGORY_META = Object.fromEntries(
  Object.entries(CATEGORY_HUES).map(([category, { icon, hue }]) => [category, { icon, hue, ...RAINBOW[hue] }]),
) as Record<AgreementCategory, CategoryStyle>;
