"use client";

import { useEffect } from "react";

/**
 * Registers /sw.js in production. The worker only shows /offline.html when a
 * page cannot load; it never stores pages or data.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Without the worker the app still works; only the offline page is missing.
    });
  }, []);
  return null;
}
