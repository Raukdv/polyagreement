import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { withTokens } from "@/lib/rich-text";

type Props = { lang: Locale; copy: Dictionary["legal"] };

/**
 * Required consent: 18+, terms, privacy policy and storing intimate or health
 * information. Sent as `consent=on`; the server checks it again. The links
 * open in a new tab so the form is not lost.
 */
export function ConsentCheckbox({ lang, copy }: Props) {
  const link = (href: string, label: string) => (
    <a href={href} target="_blank" rel="noopener" className="font-medium text-primary underline-offset-2 hover:underline">
      {label}
    </a>
  );
  return (
    <label className="flex items-start gap-2.5 text-sm text-pretty">
      <input type="checkbox" name="consent" required className="mt-0.5 size-4 shrink-0 accent-primary" />
      <span>
        {withTokens(copy.consentLabel, {
          terms: link(`/${lang}/terms`, copy.terms),
          privacy: link(`/${lang}/privacy`, copy.privacy),
        })}
      </span>
    </label>
  );
}
