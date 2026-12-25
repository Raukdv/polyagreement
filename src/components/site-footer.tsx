import Link from "next/link";
import { CONTACT_EMAIL } from "@/content/legal";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";

const LINK =
  "rounded-sm py-1 transition outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50";

/** Footer on every page: who runs the app, legal pages and contact. */
export function SiteFooter({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <footer className="border-t bg-background/60">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>{dict.legal.footerIndependent}</p>
        <nav aria-label={dict.legal.footerNav} className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href={`/${lang}/guide`} className={LINK}>
            {dict.common.guide}
          </Link>
          <Link href={`/${lang}/privacy`} className={LINK}>
            {dict.legal.footerPrivacy}
          </Link>
          <Link href={`/${lang}/terms`} className={LINK}>
            {dict.legal.footerTerms}
          </Link>
          <a href={`mailto:${CONTACT_EMAIL}`} className={LINK}>
            {dict.legal.footerContact}
          </a>
        </nav>
      </div>
    </footer>
  );
}
