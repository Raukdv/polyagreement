import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import { notFound } from "next/navigation";
import { createElement, type ReactElement } from "react";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getNegotiationLog, getSpace, getSpaceNotes, requireUser } from "@/lib/dal";
import { SpacePdf } from "@/lib/pdf/space-pdf";

/** "Mi espacio: Ana & Leo" -> "mi-espacio-ana-leo" (ASCII, safe in headers). */
function slugify(value: string): string {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "space"
  );
}

/**
 * PDF of a space, generated on demand for the signed-in member. Every read
 * goes through their session, so RLS decides what is included; private
 * notes are left out even when they are the viewer's own.
 */
export async function GET(_request: Request, ctx: RouteContext<"/[lang]/spaces/[spaceId]/pdf">) {
  const { lang, spaceId } = await ctx.params;
  if (!hasLocale(lang)) notFound();

  const { userId } = await requireUser(lang);
  const [space, negotiated, notes] = await Promise.all([
    getSpace(lang, spaceId),
    getNegotiationLog(lang, spaceId),
    getSpaceNotes(lang, spaceId),
  ]);
  const dict = getDictionary(lang);

  const document = createElement(SpacePdf, {
    lang,
    dict,
    space,
    negotiated,
    notes,
    viewerId: userId,
    generatedAt: new Date(),
  }) as unknown as ReactElement<DocumentProps>;
  const pdf = await renderToBuffer(document);

  const date = new Date().toISOString().slice(0, 10);
  const fileName = `${slugify(space.name)}-${dict.pdf.fileName}-${date}.pdf`;

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
