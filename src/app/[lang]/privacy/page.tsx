import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";
import { PublicHeader } from "@/components/public-header";
import { getLegal, plainLegalText } from "@/content/legal";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  const content = getLegal(lang);
  const doc = content.privacy;
  return { title: `${doc.metaTitle} · ${dict.common.appName}`, description: plainLegalText(doc.intro, content) };
}

/** Public privacy policy. */
export default async function PrivacyPage() {
  const { lang, dict } = await getI18n();
  const content = getLegal(lang);
  return (
    <>
      <PublicHeader lang={lang} dict={dict} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pt-6 pb-16 sm:pt-10">
        <LegalDocument lang={lang} content={content} doc={content.privacy} />
      </main>
    </>
  );
}
