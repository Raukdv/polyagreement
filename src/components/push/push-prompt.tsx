"use client";

import { BellRing, Loader2 } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { useMounted } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { canAskForPush, enablePush, syncPush } from "@/lib/push/client";

const DISMISSED_KEY = "polyagreement:push-prompt";

/** Keeps this device's subscription assigned to whoever is signed in (once per tab). */
export function usePushSync(lang: Locale) {
  useEffect(() => {
    void syncPush(lang);
  }, [lang]);
}

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === "dismissed";
  } catch {
    // Storage blocked: just offer it.
    return false;
  }
}

/** In the bell: offer notices once; "Not now" hides it for good on this device. */
export function PushPrompt({ lang, copy }: { lang: Locale; copy: Dictionary["push"] }) {
  // Browser-only checks: never during the server render or hydration.
  const mounted = useMounted();
  const [hidden, setHidden] = useState(false);
  const [busy, startBusy] = useTransition();

  if (!mounted || hidden || wasDismissed() || (!busy && !canAskForPush())) return null;

  function dismiss() {
    try {
      localStorage.setItem(DISMISSED_KEY, "dismissed");
    } catch {
      // Hidden for this visit only.
    }
    setHidden(true);
  }

  function enable() {
    startBusy(async () => {
      const result = await enablePush(lang);
      if (result === "on") toast.success(copy.device.enabled);
      else if (result === "failed") toast.error(copy.device.failed);
      else if (result === "denied") toast.error(copy.device.denied);
      if (result !== "failed") setHidden(true);
    });
  }

  return (
    <div className="flex items-start gap-3 border-b px-3 py-2.5">
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-rb-violet-100 text-rb-violet-800">
        <BellRing className="size-3.5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-sm">{copy.prompt.text}</p>
        <div className="flex gap-2">
          <Button size="xs" onClick={enable} disabled={busy}>
            {busy && <Loader2 className="animate-spin" aria-hidden />}
            {copy.prompt.enable}
          </Button>
          <Button size="xs" variant="ghost" onClick={dismiss} disabled={busy}>
            {copy.prompt.dismiss}
          </Button>
        </div>
      </div>
    </div>
  );
}
