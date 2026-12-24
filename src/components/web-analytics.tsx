"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

/**
 * Before a page view leaves the browser: drop the query and the hash (email
 * link tokens, `next` redirects that may carry an invitation, filters) and
 * replace invitation tokens and record ids in the path, so the analytics
 * only ever see the shape of a page, never a secret or a private space.
 */
function redact(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url);
  url.search = "";
  url.hash = "";
  url.pathname = url.pathname.replace(/\/invite\/[^/]+/, "/invite/[token]").replace(UUID, "[id]");
  return { ...event, url: url.toString() };
}

/** Vercel Web Analytics (cookieless) on every page. */
export function WebAnalytics() {
  return <Analytics beforeSend={redact} />;
}
