export type DiffPart = { kind: "same" | "removed" | "added"; text: string };

/** Above this many token pairs (~8 MB), skip the word diff and show whole texts. Two 4000-character texts fit. */
const MAX_CELLS = 2_500_000;

/**
 * Words, whitespace and punctuation are separate tokens, so adding a comma
 * marks only the comma, not the whole word before it.
 */
function tokenize(text: string): string[] {
  return text.split(/(\s+|[.,;:!?¡¿"'“”‘’«»()[\]{}…—–-])/).filter((t) => t.length > 0);
}

function push(parts: DiffPart[], kind: DiffPart["kind"], text: string) {
  const last = parts[parts.length - 1];
  if (last && last.kind === kind) last.text += text;
  else parts.push({ kind, text });
}

/**
 * Word-level diff (longest common subsequence). Whitespace is kept as its
 * own token so the result rebuilds both texts exactly.
 */
export function diffWords(before: string, after: string): DiffPart[] {
  // Same letters stored in different Unicode forms (é vs e + ´) compare equal.
  const a = tokenize(before.normalize("NFC"));
  const b = tokenize(after.normalize("NFC"));
  const parts: DiffPart[] = [];

  if (a.length * b.length > MAX_CELLS) {
    if (before) parts.push({ kind: "removed", text: before });
    if (after) parts.push({ kind: "added", text: after });
    return parts;
  }

  // lcs[i][j] = LCS length of a[i..] and b[j..]
  const lcs: Uint32Array[] = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push(parts, "same", a[i]);
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      push(parts, "removed", a[i++]);
    } else {
      push(parts, "added", b[j++]);
    }
  }
  while (i < a.length) push(parts, "removed", a[i++]);
  while (j < b.length) push(parts, "added", b[j++]);
  return parts;
}
