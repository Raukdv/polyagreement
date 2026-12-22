/**
 * Rainbow pastel palette (tokens in globals.css). Class names are written out
 * in full so Tailwind can find them.
 */

export const RAINBOW_HUES = ["red", "orange", "yellow", "green", "teal", "blue", "violet"] as const;
export type RainbowHue = (typeof RAINBOW_HUES)[number];

export type HueClasses = {
  /** Soft surface. */
  surface: string;
  /** Icon tile / chip: soft background + readable ink. */
  chip: string;
  /** Text or icon in the hue. */
  ink: string;
  /** Left accent bar on cards. */
  accent: string;
  /** Small bullet. */
  dot: string;
  /** Border on hover/focus for interactive cards. */
  hover: string;
  /** Subtle border. */
  border: string;
};

export const RAINBOW: Record<RainbowHue, HueClasses> = {
  red: {
    surface: "bg-rb-red-50",
    chip: "bg-rb-red-100 text-rb-red-700",
    ink: "text-rb-red-700",
    accent: "border-l-rb-red-400",
    dot: "bg-rb-red-400",
    hover: "hover:border-rb-red-300 focus-visible:border-rb-red-300",
    border: "border-rb-red-200",
  },
  orange: {
    surface: "bg-rb-orange-50",
    chip: "bg-rb-orange-100 text-rb-orange-700",
    ink: "text-rb-orange-700",
    accent: "border-l-rb-orange-400",
    dot: "bg-rb-orange-400",
    hover: "hover:border-rb-orange-300 focus-visible:border-rb-orange-300",
    border: "border-rb-orange-200",
  },
  yellow: {
    surface: "bg-rb-yellow-50",
    chip: "bg-rb-yellow-100 text-rb-yellow-700",
    ink: "text-rb-yellow-700",
    accent: "border-l-rb-yellow-400",
    dot: "bg-rb-yellow-400",
    hover: "hover:border-rb-yellow-300 focus-visible:border-rb-yellow-300",
    border: "border-rb-yellow-200",
  },
  green: {
    surface: "bg-rb-green-50",
    chip: "bg-rb-green-100 text-rb-green-700",
    ink: "text-rb-green-700",
    accent: "border-l-rb-green-400",
    dot: "bg-rb-green-400",
    hover: "hover:border-rb-green-300 focus-visible:border-rb-green-300",
    border: "border-rb-green-200",
  },
  teal: {
    surface: "bg-rb-teal-50",
    chip: "bg-rb-teal-100 text-rb-teal-700",
    ink: "text-rb-teal-700",
    accent: "border-l-rb-teal-400",
    dot: "bg-rb-teal-400",
    hover: "hover:border-rb-teal-300 focus-visible:border-rb-teal-300",
    border: "border-rb-teal-200",
  },
  blue: {
    surface: "bg-rb-blue-50",
    chip: "bg-rb-blue-100 text-rb-blue-700",
    ink: "text-rb-blue-700",
    accent: "border-l-rb-blue-400",
    dot: "bg-rb-blue-400",
    hover: "hover:border-rb-blue-300 focus-visible:border-rb-blue-300",
    border: "border-rb-blue-200",
  },
  violet: {
    surface: "bg-rb-violet-50",
    chip: "bg-rb-violet-100 text-rb-violet-700",
    ink: "text-rb-violet-700",
    accent: "border-l-rb-violet-400",
    dot: "bg-rb-violet-400",
    hover: "hover:border-rb-violet-300 focus-visible:border-rb-violet-300",
    border: "border-rb-violet-200",
  },
};

/** Stable hue for an id (space, person): same id → same color everywhere. */
export function hueFor(id: string): RainbowHue {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return RAINBOW_HUES[Math.abs(hash) % RAINBOW_HUES.length];
}
