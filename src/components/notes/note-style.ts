import type { NoteColor } from "@/lib/types";

/** Sticky-note look per colour (rainbow palette, so dark mode follows). "pink" uses the soft red. */
export const NOTE_STYLE: Record<NoteColor, { card: string; swatch: string; accent: string }> = {
  yellow: { card: "bg-rb-yellow-100 border-rb-yellow-200", swatch: "bg-rb-yellow-300", accent: "accent-rb-yellow-700" },
  pink: { card: "bg-rb-red-100 border-rb-red-200", swatch: "bg-rb-red-300", accent: "accent-rb-red-700" },
  blue: { card: "bg-rb-blue-100 border-rb-blue-200", swatch: "bg-rb-blue-300", accent: "accent-rb-blue-700" },
  green: { card: "bg-rb-green-100 border-rb-green-200", swatch: "bg-rb-green-300", accent: "accent-rb-green-700" },
  violet: { card: "bg-rb-violet-100 border-rb-violet-200", swatch: "bg-rb-violet-300", accent: "accent-rb-violet-700" },
  orange: { card: "bg-rb-orange-100 border-rb-orange-200", swatch: "bg-rb-orange-300", accent: "accent-rb-orange-700" },
};

/** What the notes UI needs to know about a person of the space. */
export type NotePerson = { id: string; name: string; avatar: string | null; photo: string | null };

/** An agreement the viewer can see and link. */
export type NoteAgreement = { id: string; title: string; href: string; dot: string; categoryLabel: string };
