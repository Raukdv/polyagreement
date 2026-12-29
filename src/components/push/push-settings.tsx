"use client";

import { BellRing, Loader2 } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { PUSH_CONFIGURED, disablePush, enablePush, pushState, type PushState } from "@/lib/push/client";

type Props = { lang: Locale; copy: Dictionary["push"]["device"] };

/** Profile: turn notices on or off for this device. */
export function PushSettings({ lang, copy }: Props) {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, startBusy] = useTransition();

  useEffect(() => {
    let alive = true;
    pushState().then((value) => {
      if (alive) setState(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!PUSH_CONFIGURED) return null;

  function change(turnOn: boolean) {
    startBusy(async () => {
      const result = turnOn ? await enablePush(lang) : await disablePush(lang);
      if (result === "failed") {
        toast.error(copy.failed);
        return;
      }
      setState(result);
      if (result === "on") toast.success(copy.enabled);
      else if (result === "off" && !turnOn) toast.success(copy.disabled);
    });
  }

  const status =
    state === "on" ? copy.on : state === "denied" ? copy.denied : state === "unsupported" ? copy.unsupported : copy.off;

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rb-violet-100 text-rb-violet-800">
          <BellRing className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="font-medium">{copy.title}</h2>
          <p className="text-xs text-muted-foreground">{copy.hint}</p>
        </div>
      </div>
      {state !== null && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground" role="status">
            {status}
          </p>
          {(state === "on" || state === "off") && (
            <Button
              variant={state === "on" ? "outline" : "default"}
              size="sm"
              className="self-start sm:self-auto"
              disabled={busy}
              onClick={() => change(state === "off")}
            >
              {busy && <Loader2 className="animate-spin" aria-hidden />}
              {state === "on" ? copy.disable : copy.enable}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
