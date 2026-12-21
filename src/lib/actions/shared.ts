import "server-only";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import type { ActionState } from "@/lib/types";

let counter = 0;

export function readLocale(formData: FormData): Locale {
  const value = formData.get("lang");
  return hasLocale(value) ? value : defaultLocale;
}

export function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function ok(message?: string): ActionState {
  return { status: "success", message, id: ++counter };
}

export function fail(message: string): ActionState {
  return { status: "error", message, id: ++counter };
}

export function dictFor(formData: FormData): { lang: Locale; dict: Dictionary } {
  const lang = readLocale(formData);
  return { lang, dict: getDictionary(lang) };
}
