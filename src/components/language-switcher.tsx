"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Languages } from "lucide-react";
import { locales, type Locale } from "@/i18n/config";
import { savePreferredLanguage } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";

type Props = { lang: Locale; label: string };

const pill = (active: boolean) =>
  cn(
    // 24 px tall at least: comfortable to tap on a phone.
    "inline-flex h-6 min-w-8 items-center justify-center rounded-full px-2 font-mono uppercase transition-colors",
    active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
  );

function Shell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1 rounded-full border bg-background p-0.5 text-xs" aria-label={label} role="group">
      <Languages className="ml-1.5 size-3.5 text-muted-foreground" aria-hidden />
      {children}
    </div>
  );
}

function Links({ lang }: { lang: Locale }) {
  // The pathname is only known at request time on dynamic routes.
  const pathname = usePathname();
  // Keep the query (filters, invitation `next`, an email link's token…).
  const query = useSearchParams().toString();

  const hrefFor = (target: Locale) => {
    const segments = pathname.split("/");
    segments[1] = target;
    return (segments.join("/") || `/${target}`) + (query ? `?${query}` : "");
  };

  return locales.map((target) => (
    <Link
      key={target}
      href={hrefFor(target)}
      onClick={() => {
        if (target !== lang) void savePreferredLanguage(target);
      }}
      aria-current={target === lang ? "true" : undefined}
      className={pill(target === lang)}
    >
      {target}
    </Link>
  ));
}

export function LanguageSwitcher({ lang, label }: Props) {
  return (
    <Shell label={label}>
      <Suspense
        fallback={locales.map((target) => (
          <span key={target} className={pill(target === lang)}>
            {target}
          </span>
        ))}
      >
        <Links lang={lang} />
      </Suspense>
    </Shell>
  );
}
