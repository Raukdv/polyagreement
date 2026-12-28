"use client";

import { useEffect } from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";

const THEME_COLOR = { light: "#ffffff", dark: "#100e14" } as const;

/** Keeps the browser / status bar color in step with a theme picked in the app. */
function ThemeColorSync() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (resolvedTheme !== "light" && resolvedTheme !== "dark") return;
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
      meta.content = THEME_COLOR[resolvedTheme];
    });
  }, [resolvedTheme]);
  return null;
}

/**
 * Light, dark or the system setting, kept on this device (localStorage) and
 * applied as the `dark` class on <html> before the first paint. The PDF and
 * the emails always stay light.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <ThemeColorSync />
      {children}
    </NextThemesProvider>
  );
}
