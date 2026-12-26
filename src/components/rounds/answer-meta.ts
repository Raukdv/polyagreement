import { CircleCheck, CircleSlash, MessageCircle, type LucideIcon } from "lucide-react";
import type { RoundAnswerValue } from "@/lib/types";

/** Icon and rainbow tones of each check-in answer. */
export const ANSWER_META: Record<
  RoundAnswerValue,
  { icon: LucideIcon; chip: string; button: string; selected: string; heading: string }
> = {
  works: {
    icon: CircleCheck,
    chip: "bg-rb-green-100 text-rb-green-800",
    button: "hover:border-rb-green-300 hover:bg-rb-green-50",
    selected: "border-rb-green-400 bg-rb-green-100 text-rb-green-800",
    heading: "text-rb-green-700",
  },
  talk: {
    icon: MessageCircle,
    chip: "bg-rb-orange-100 text-rb-orange-800",
    button: "hover:border-rb-orange-300 hover:bg-rb-orange-50",
    selected: "border-rb-orange-400 bg-rb-orange-100 text-rb-orange-800",
    heading: "text-rb-orange-700",
  },
  obsolete: {
    icon: CircleSlash,
    chip: "bg-muted text-muted-foreground",
    button: "hover:border-foreground/30 hover:bg-muted",
    selected: "border-foreground/40 bg-muted text-foreground",
    heading: "text-muted-foreground",
  },
};
