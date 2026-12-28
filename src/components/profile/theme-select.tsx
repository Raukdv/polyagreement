"use client";

import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useId } from "react";
import { useMounted } from "@/components/theme-toggle";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";

const THEMES: { value: "light" | "dark" | "system"; icon: LucideIcon }[] = [
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
  { value: "system", icon: Monitor },
];

/**
 * Light / dark / same as the system. Applies at once and is kept on this
 * device, so it is not part of the profile form that gets saved.
 */
export function ThemeSelect({ copy }: { copy: Dictionary["profile"] }) {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const name = useId();

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">{copy.theme}</legend>
      <div className="grid max-w-md grid-cols-3 gap-2">
        {THEMES.map(({ value, icon: Icon }) => (
          <label key={value} className="cursor-pointer">
            {/* No `name` the profile form would send: the theme is saved on the device. */}
            <input
              type="radio"
              name={name}
              form="theme-select-none"
              value={value}
              checked={mounted && theme === value}
              onChange={() => setTheme(value)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "flex min-h-9 items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-center text-sm leading-tight transition-colors",
                "peer-checked:border-primary peer-checked:bg-primary/10 peer-checked:text-primary",
                "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              {copy.themes[value]}
            </span>
          </label>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{copy.themeHint}</p>
    </fieldset>
  );
}
