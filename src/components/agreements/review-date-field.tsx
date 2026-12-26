"use client";

import { useId, useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { dayFromToday } from "@/lib/day";
import { REVIEW_MAX_DAYS, type AgreementCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

const PRESETS = { in1m: 1, in3m: 3, in6m: 6, in1y: 12 } as const;
type Choice = "none" | keyof typeof PRESETS | "custom";

const selectClass =
  "h-8 min-w-0 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Review date of an agreement: none, a preset (1, 3, 6 or 12 months) or a
 * date, plus "it's a trial" on negotiables. Sends `reviewOn` ("" or
 * YYYY-MM-DD) and `trial` ("on") with the form.
 */
export function ReviewDateField({
  copy,
  category,
  defaultValue = null,
  defaultTrial = false,
  showHint = true,
}: {
  copy: Dictionary["reviewDate"];
  category: AgreementCategory;
  defaultValue?: string | null;
  defaultTrial?: boolean;
  showHint?: boolean;
}) {
  const [choice, setChoice] = useState<Choice>(defaultValue ? "custom" : "none");
  // Presets are computed when chosen (today's date never runs during render).
  const [day, setDay] = useState(defaultValue ?? "");
  const [limits, setLimits] = useState<{ min: string; max: string } | null>(null);
  const [trial, setTrial] = useState(defaultTrial);
  const ids = { choice: useId(), date: useId(), hint: useId(), trialHint: useId() };
  const value = choice === "none" ? "" : day;

  function choose(next: Choice) {
    setChoice(next);
    if (next === "none") return;
    if (next === "custom") {
      // Tomorrow in the person's calendar is never before today on the server (UTC).
      const bounds = { min: dayFromToday({ days: 1 }), max: dayFromToday({ days: REVIEW_MAX_DAYS - 1 }) };
      setLimits(bounds);
      if (!day || day < bounds.min) setDay(dayFromToday({ months: 1 }));
      return;
    }
    setDay(dayFromToday({ months: PRESETS[next] }));
  }

  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={showHint ? ids.hint : undefined}>
      <legend className="text-sm font-medium">{copy.field}</legend>
      <input type="hidden" name="reviewOn" value={value} />
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={ids.choice} className="sr-only">
          {copy.field}
        </label>
        <select
          id={ids.choice}
          value={choice}
          onChange={(e) => choose(e.target.value as Choice)}
          className={cn(selectClass, "flex-1 basis-36")}
        >
          <option value="none">{copy.none}</option>
          {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((key) => (
            <option key={key} value={key}>
              {copy[key]}
            </option>
          ))}
          <option value="custom">{copy.custom}</option>
        </select>
        {choice === "custom" && (
          <>
            <label htmlFor={ids.date} className="sr-only">
              {copy.dateLabel}
            </label>
            <input
              id={ids.date}
              type="date"
              required
              value={day}
              min={limits?.min}
              max={limits?.max}
              onChange={(e) => setDay(e.target.value)}
              className={cn(selectClass, "flex-1 basis-36")}
            />
          </>
        )}
      </div>
      {showHint && (
        <p id={ids.hint} className="text-xs text-muted-foreground">
          {copy.fieldHint}
        </p>
      )}
      {category === "negotiable" && (
        <div className="flex flex-col gap-1">
          <label
            className={cn(
              "flex w-fit cursor-pointer items-center gap-2 text-sm",
              value === "" && "cursor-not-allowed opacity-50",
            )}
          >
            <input
              type="checkbox"
              name="trial"
              checked={trial && value !== ""}
              disabled={value === ""}
              onChange={(e) => setTrial(e.target.checked)}
              aria-describedby={ids.trialHint}
              className="size-4 accent-primary"
            />
            {copy.trial}
          </label>
          <p id={ids.trialHint} className="text-xs text-muted-foreground">
            {copy.trialHint}
          </p>
        </div>
      )}
    </fieldset>
  );
}
