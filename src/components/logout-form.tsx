"use client";

import type { Locale } from "@/i18n/config";
import { logout } from "@/lib/actions/auth";
import { leavePush } from "@/lib/push/client";

/**
 * Sign out. First stops notices to this device, so the next person who
 * uses it does not get them.
 */
export function LogoutForm({ lang, className, children }: { lang: Locale; className?: string; children: React.ReactNode }) {
  return (
    <form
      className={className}
      action={async (formData) => {
        const endpoint = await leavePush();
        if (endpoint) formData.set("push_endpoint", endpoint);
        await logout(formData);
      }}
    >
      <input type="hidden" name="lang" value={lang} />
      {children}
    </form>
  );
}
