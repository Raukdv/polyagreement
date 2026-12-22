import { Handshake, MessagesSquare, ShieldAlert, Fence, type LucideIcon } from "lucide-react";
import type { AgreementCategory } from "@/lib/types";

type CategoryStyle = {
  icon: LucideIcon;
  /** Soft background + text for chips and icon badges. */
  chip: string;
  /** Left accent border for cards. */
  accent: string;
  /** Small bullet in previews. */
  dot: string;
  /** Border on hover/focus for access cards. */
  hover: string;
};

export const CATEGORY_META: Record<AgreementCategory, CategoryStyle> = {
  base: {
    icon: Handshake,
    chip: "bg-sky-100 text-sky-800",
    accent: "border-l-sky-400",
    dot: "bg-sky-400",
    hover: "hover:border-sky-300 focus-visible:border-sky-300",
  },
  negotiable: {
    icon: MessagesSquare,
    chip: "bg-amber-100 text-amber-800",
    accent: "border-l-amber-400",
    dot: "bg-amber-400",
    hover: "hover:border-amber-300 focus-visible:border-amber-300",
  },
  non_negotiable: {
    icon: ShieldAlert,
    chip: "bg-rose-100 text-rose-800",
    accent: "border-l-rose-400",
    dot: "bg-rose-400",
    hover: "hover:border-rose-300 focus-visible:border-rose-300",
  },
  boundary: {
    icon: Fence,
    chip: "bg-violet-100 text-violet-800",
    accent: "border-l-violet-400",
    dot: "bg-violet-400",
    hover: "hover:border-violet-300 focus-visible:border-violet-300",
  },
};
