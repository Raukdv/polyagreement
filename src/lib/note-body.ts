/**
 * Checklists inside a space note: a line that starts with "[ ]" or "[x]"
 * (optionally after "- " or "* ") is an item. The same pattern lives in the
 * database function toggle_space_note_item(), which ticks one item.
 */
const ITEM = /^(\s*(?:[-*]\s+)?)\[( |x|X)\](.*)$/;

export type NoteLine =
  | { kind: "text"; text: string }
  /** `line` counts from 1; `raw` is the text after the box, as stored (sent back when ticking). */
  | { kind: "item"; line: number; checked: boolean; text: string; raw: string };

export function parseNoteBody(body: string): NoteLine[] {
  return body.split("\n").map((text, index): NoteLine => {
    const match = ITEM.exec(text);
    if (!match) return { kind: "text", text };
    return { kind: "item", line: index + 1, checked: match[2] !== " ", text: match[3].trim(), raw: match[3] };
  });
}

/** Ticked and total items, or null when the note has no checklist. */
export function noteProgress(lines: NoteLine[]): { done: number; total: number } | null {
  const items = lines.filter((line) => line.kind === "item");
  if (items.length === 0) return null;
  return { done: items.filter((item) => item.checked).length, total: items.length };
}

/** Text as stored: "\n" line breaks, no trailing spaces at line ends, trimmed. */
export function normalizeNoteBody(body: string): string {
  return body
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""))
    .join("\n")
    .trim();
}

/** First line with text (without its box): a short label for the note. */
export function noteFirstLine(body: string): string {
  const first = parseNoteBody(body).find((line) => line.text.trim() !== "");
  return first ? first.text.trim() : "";
}

/** The text on one line, boxes shown as "☐" / "☑" (search snippets). */
export function notePlainText(body: string): string {
  return parseNoteBody(body)
    .map((line) => (line.kind === "item" ? `${line.checked ? "☑" : "☐"} ${line.text}` : line.text.trim()))
    .filter(Boolean)
    .join(" · ");
}
