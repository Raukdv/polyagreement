"use client";

import { AlarmClock } from "lucide-react";
import { useActionState, useState } from "react";
import { ConfirmAction } from "@/components/confirm-action";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { deleteReminder, saveReminder } from "@/lib/actions/reminders";
import { REMINDER_FREQUENCIES, initialActionState, type SpaceReminder } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  spaceId: string;
  reminder: SpaceReminder | null;
  copy: { reminders: Dictionary["reminders"]; common: Dictionary["common"] };
};

/** The signed-in person's own reminder for this space: off, or every 7/15/30 days. */
export function ReminderPanel({ lang, spaceId, reminder, copy }: Props) {
  const t = copy.reminders;
  const [editing, setEditing] = useState(false);
  const [state, action] = useActionState(saveReminder, initialActionState);
  useActionToast(state, () => setEditing(false));

  // next_run_on is a plain date: format it in UTC so it never shifts a day.
  const nextLabel = reminder
    ? t.next.replace(
        "{date}",
        new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" }).format(
          new Date(`${reminder.next_run_on}T00:00:00Z`),
        ),
      )
    : null;
  const showForm = !reminder || editing;

  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm">
      <header className="flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-rb-teal-100 text-rb-teal-800">
          <AlarmClock className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 font-medium">
            {t.title}
            {reminder && (
              <span className="rounded-full bg-rb-teal-100 px-2 py-0.5 text-[11px] font-medium text-rb-teal-800">
                {t.on}
              </span>
            )}
          </h2>
          <p className="text-xs text-muted-foreground">{t.hint}</p>
        </div>
      </header>

      {reminder && !editing && (
        <div className="flex flex-col gap-2 rounded-xl bg-muted/50 px-3 py-2 text-sm">
          <p className="font-medium break-words">{reminder.title ?? t.defaultTitle}</p>
          <p className="text-xs text-muted-foreground">
            {t.every.replace("{days}", String(reminder.frequency_days))} · {nextLabel}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="xs" onClick={() => setEditing(true)}>
              {copy.common.edit}
            </Button>
            <ConfirmAction
              action={deleteReminder}
              fields={{ lang, spaceId }}
              title={t.turnOffTitle}
              description={t.turnOffDescription}
              confirmLabel={t.turnOff}
              cancelLabel={copy.common.cancel}
              trigger={
                <Button variant="ghost" size="xs">
                  {t.turnOff}
                </Button>
              }
            />
          </div>
        </div>
      )}

      {showForm && (
        <form action={action} className="flex flex-col gap-3">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="spaceId" value={spaceId} />
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-xs font-medium text-muted-foreground">{t.frequency}</legend>
            <div className="grid grid-cols-3 gap-1.5">
              {REMINDER_FREQUENCIES.map((days) => (
                <label
                  key={days}
                  className={cn(
                    "flex cursor-pointer items-center justify-center rounded-lg border px-2 py-1.5 text-center text-xs transition",
                    "has-checked:border-rb-teal-300 has-checked:bg-rb-teal-50 has-checked:font-medium has-checked:text-rb-teal-800",
                    "has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  )}
                >
                  <input
                    type="radio"
                    name="frequency"
                    value={days}
                    defaultChecked={(reminder?.frequency_days ?? 15) === days}
                    className="sr-only"
                  />
                  {t.every.replace("{days}", String(days))}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`reminder-title-${spaceId}`} className="text-xs text-muted-foreground">
              {t.customTitle}
            </Label>
            <Input
              id={`reminder-title-${spaceId}`}
              name="title"
              maxLength={80}
              defaultValue={reminder?.title ?? ""}
              placeholder={t.defaultTitle}
              className="h-9"
            />
          </div>
          <p className="text-xs text-muted-foreground">{t.delivery}</p>
          <div className="flex justify-end gap-2">
            {editing && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>
                {copy.common.cancel}
              </Button>
            )}
            <SubmitButton size="sm">{reminder ? copy.common.save : t.turnOn}</SubmitButton>
          </div>
        </form>
      )}
    </section>
  );
}
