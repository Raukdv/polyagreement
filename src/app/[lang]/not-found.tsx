import type { Metadata } from "next";
import { NotFoundView } from "@/components/not-found-view";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: `${dict.notFound.metaTitle} · ${dict.common.appName}` };
}

/** 404 under /[lang]: notFound() calls (unknown space, category…) and unmatched URLs ([...rest]). */
export default async function NotFound() {
  const { lang, dict } = await getI18n();
  return <NotFoundView lang={lang} dict={dict} />;
}
