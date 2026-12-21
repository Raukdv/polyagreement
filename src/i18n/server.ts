import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { hasLocale, type Locale } from "./config";
import { getDictionary, type Dictionary } from "./get-dictionary";

/**
 * Active locale + dictionary for Server Components. Reads the root `[lang]`
 * param, so it is safe in prerendered shells (no dynamic params awaited).
 */
export async function getI18n(): Promise<{ lang: Locale; dict: Dictionary }> {
  const value = await lang();
  if (!hasLocale(value)) notFound();
  return { lang: value, dict: getDictionary(value) };
}
