import Link from "next/link";
import type { ReactNode } from "react";
import { CONTACT_EMAIL, type LegalContent, type LegalDocument as LegalDoc } from "@/content/legal";
import type { Locale } from "@/i18n/config";
import { withTokens } from "@/lib/rich-text";

type Props = { lang: Locale; content: LegalContent; doc: LegalDoc };

const LINK = "font-medium text-primary underline-offset-2 hover:underline";

/** Privacy policy or terms of use: title, date, table of contents and sections. */
export function LegalDocument({ lang, content, doc }: Props) {
  const tokens: Record<string, ReactNode> = {
    email: (
      <a href={`mailto:${CONTACT_EMAIL}`} className={`${LINK} break-all`}>
        {CONTACT_EMAIL}
      </a>
    ),
    privacy: (
      <Link href={`/${lang}/privacy`} className={LINK}>
        {content.linkLabels.privacy}
      </Link>
    ),
    terms: (
      <Link href={`/${lang}/terms`} className={LINK}>
        {content.linkLabels.terms}
      </Link>
    ),
    guide: (
      <Link href={`/${lang}/guide`} className={LINK}>
        {content.linkLabels.guide}
      </Link>
    ),
  };
  const text = (value: string) => withTokens(value, tokens);

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance">{doc.title}</h1>
        <p className="text-sm text-muted-foreground">
          {content.updatedLabel}: {content.updated}
        </p>
        <p className="text-base text-pretty text-muted-foreground">{text(doc.intro)}</p>
      </header>

      <nav aria-label={content.tocLabel} className="rounded-2xl border bg-card p-4 shadow-xs">
        <h2 className="mb-2 text-sm font-medium">{content.tocLabel}</h2>
        <ol className="grid list-decimal gap-1 pl-5 text-sm sm:grid-cols-2 sm:gap-x-6">
          {doc.sections.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`} className="text-muted-foreground hover:text-foreground hover:underline">
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {doc.sections.map((section, index) => (
        <section key={section.id} id={section.id} className="flex scroll-mt-6 flex-col gap-3">
          <h2 className="text-lg font-semibold tracking-tight">
            {index + 1}. {section.title}
          </h2>
          {section.paragraphs?.map((paragraph, i) => (
            <p key={i} className="text-sm leading-relaxed text-pretty">
              {text(paragraph)}
            </p>
          ))}
          {section.items && (
            <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-pretty">
              {section.items.map((item, i) => (
                <li key={i}>{text(item)}</li>
              ))}
            </ul>
          )}
          {section.after?.map((paragraph, i) => (
            <p key={i} className="text-sm leading-relaxed text-pretty">
              {text(paragraph)}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}
