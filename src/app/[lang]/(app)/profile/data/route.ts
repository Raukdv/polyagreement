import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { buildDataExport } from "@/lib/data-export";
import { requireUser } from "@/lib/dal";

const NO_STORE = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

/**
 * "Download my data": a JSON file with everything the signed-in person
 * wrote or answered. Reads go through their own session (RLS), so it never
 * includes more than they can see; see buildDataExport for what is left out.
 */
export async function GET(_request: Request, ctx: RouteContext<"/[lang]/profile/data">) {
  const { lang } = await ctx.params;
  if (!hasLocale(lang)) notFound();

  // Outside the try: without a session this redirects to the login page.
  const { supabase, userId } = await requireUser(lang);
  const dict = getDictionary(lang);

  try {
    const data = await buildDataExport(supabase, userId, lang);
    const date = new Date().toISOString().slice(0, 10);
    const fileName = `polyagreement-${dict.profile.dataExport.fileName}-${date}.json`;

    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        ...NO_STORE,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch {
    return Response.json({ error: "export_failed" }, { status: 500, headers: NO_STORE });
  }
}
