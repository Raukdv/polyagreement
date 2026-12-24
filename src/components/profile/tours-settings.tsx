"use client";

import { CircleHelp } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { useTours } from "@/components/tours/tour-provider";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/i18n/get-dictionary";

/** Turn the per-section tutorials back on (all of them) or off. */
export function ToursSettings({ copy, error }: { copy: Dictionary["tours"]["settings"]; error: string }) {
  const { state, setEnabled } = useTours();
  const [pending, startTransition] = useTransition();
  const off = state?.off ?? false;

  function change(enabled: boolean) {
    startTransition(async () => {
      const saved = await setEnabled(enabled);
      if (saved) toast.success(enabled ? copy.resetDone : copy.disabledDone);
      else toast.error(error);
    });
  }

  return (
    <section
      aria-labelledby="tours-section-title"
      data-tour="profileTours"
      className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rb-blue-100 text-rb-blue-700">
          <CircleHelp className="size-4" aria-hidden />
        </span>
        <div>
          <h2 id="tours-section-title" className="font-medium">
            {copy.title}
          </h2>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {state === null ? copy.hint : off ? copy.statusOff : copy.statusOn}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" disabled={pending || state === null} onClick={() => change(true)}>
          {copy.reset}
        </Button>
        {!off && (
          <Button variant="ghost" size="sm" disabled={pending || state === null} onClick={() => change(false)}>
            {copy.disable}
          </Button>
        )}
      </div>
    </section>
  );
}
