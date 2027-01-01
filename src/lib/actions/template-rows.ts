import "server-only";
import { isTemplateId, templateRows, type TemplateId } from "@/content/templates";
import type { Locale } from "@/i18n/config";
import type { requireUser } from "@/lib/dal";
import type { AgreementCategory } from "@/lib/types";

type Supabase = Awaited<ReturnType<typeof requireUser>>["supabase"];

/** A template is never bigger than this; anything longer is not from the form. */
const MAX_TEMPLATE_ITEMS = 20;

/**
 * The template and agreement keys picked in a form (`templateId` and repeated
 * `templateItems`). null when no template was chosen; "invalid" when the
 * fields don't name a real template.
 */
export function readTemplateChoice(formData: FormData): { id: TemplateId; keys: string[] } | null | "invalid" {
  const id = formData.get("templateId");
  if (id === null || id === "") return null;
  if (typeof id !== "string" || !isTemplateId(id)) return "invalid";
  const keys = formData.getAll("templateItems").filter((v): v is string => typeof v === "string");
  if (keys.length > MAX_TEMPLATE_ITEMS) return "invalid";
  return { id, keys };
}

/**
 * Adds the chosen template agreements to a space as the user's own, visible
 * to the whole space and with no one else involved. Text comes from the
 * template, never from the form. Only the categories the space uses (the
 * database refuses the rest). Returns how many were added, or null on error.
 */
export async function insertTemplateAgreements(
  supabase: Supabase,
  userId: string,
  spaceId: string,
  lang: Locale,
  choice: { id: TemplateId; keys: string[] },
  categories: readonly AgreementCategory[],
): Promise<number | null> {
  const rows = templateRows(lang, choice.id, choice.keys).filter((row) => categories.includes(row.category));
  if (rows.length === 0) return 0;
  const { error } = await supabase.from("agreements").insert(
    rows.map((row) => ({
      space_id: spaceId,
      author_id: userId,
      category: row.category,
      title: row.title,
      description: row.details,
      visibility: "space",
    })),
  );
  return error ? null : rows.length;
}
