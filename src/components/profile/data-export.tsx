"use client";

import { Download, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";

type Props = { lang: Locale; copy: Dictionary["profile"]["dataExport"]; error: string };

/** File name from `Content-Disposition: attachment; filename="..."`. */
function fileNameFrom(header: string | null, fallback: string): string {
  const match = header?.match(/filename="([^"]+)"/);
  return match?.[1] ?? fallback;
}

/**
 * "Download my data": fetches the JSON file (so a failure shows a message
 * instead of a broken download) and saves it with the name the server gives.
 */
export function DataExport({ lang, copy, error }: Props) {
  const [pending, setPending] = useState(false);

  async function download() {
    setPending(true);
    try {
      const response = await fetch(`/${lang}/profile/data`, { cache: "no-store" });
      const type = response.headers.get("Content-Type") ?? "";
      // A lost session ends on the login page (HTML), not on the file.
      if (!response.ok || response.redirected || !type.includes("application/json")) throw new Error();

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileNameFrom(response.headers.get("Content-Disposition"), `polyagreement-${copy.fileName}.json`);
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(copy.done);
    } catch {
      toast.error(error);
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      aria-labelledby="data-export-title"
      className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rb-green-100 text-rb-green-700">
          <Download className="size-4" aria-hidden />
        </span>
        <div>
          <h2 id="data-export-title" className="font-medium">
            {copy.title}
          </h2>
          <p className="text-xs text-muted-foreground">{copy.hint}</p>
        </div>
      </div>
      <Button variant="outline" size="sm" className="self-start" disabled={pending} onClick={download}>
        {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : <Download aria-hidden />}
        {pending ? copy.preparing : copy.button}
      </Button>
    </section>
  );
}
