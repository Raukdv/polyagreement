import { notFound } from "next/navigation";

/**
 * Catch-all for URLs that match no route under /[lang]. The root layout is
 * the dynamic [lang] segment, so unmatched URLs would otherwise skip
 * [lang]/not-found.tsx and show Next's untranslated default 404.
 */
export default function CatchAll() {
  notFound();
}
