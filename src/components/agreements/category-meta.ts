import { Handshake, MessagesSquare, ShieldAlert, Fence, type LucideIcon } from "lucide-react";
import type { AgreementCategory } from "@/lib/types";

type CategoryStyle = {
  icon: LucideIcon;
  /** Soft background + text for chips and icon badges. */
  chip: string;
  /** Left accent border for cards. */
  accent: string;
};

export const CATEGORY_META: Record<AgreementCategory, CategoryStyle> = {
  base: {
    icon: Handshake,
    chip: "bg-sky-100 text-sky-800",
    accent: "border-l-sky-400",
  },
  negotiable: {
    icon: MessagesSquare,
    chip: "bg-amber-100 text-amber-800",
    accent: "border-l-amber-400",
  },
  non_negotiable: {
    icon: ShieldAlert,
    chip: "bg-rose-100 text-rose-800",
    accent: "border-l-rose-400",
  },
  boundary: {
    icon: Fence,
    chip: "bg-violet-100 text-violet-800",
    accent: "border-l-violet-400",
  },
};
