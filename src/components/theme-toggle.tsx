"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

const noop = () => () => {};

/** True once on the client: the theme is unknown while rendering on the server. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

/** Sun/moon button in the top bar: switches between light and dark. */
export function ThemeToggle({ copy }: { copy: { toDark: string; toLight: string } }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const dark = mounted && resolvedTheme === "dark";
  const label = dark ? copy.toLight : copy.toDark;

  return (
    <Button variant="ghost" size="icon-sm" aria-label={label} title={label} onClick={() => setTheme(dark ? "light" : "dark")}>
      {/* Both icons in the HTML, shown by the theme class: no flash before hydration. */}
      <Moon aria-hidden className="dark:hidden" />
      <Sun aria-hidden className="hidden dark:block" />
    </Button>
  );
}
