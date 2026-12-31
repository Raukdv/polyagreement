import { findMatch } from "@/lib/search";

/** `text` with the first match of `query` (already folded) marked. */
export function Highlight({ text, query }: { text: string; query: string }) {
  const match = query ? findMatch(text, query) : null;
  if (!match) return <>{text}</>;
  const [start, end] = match;
  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded-sm bg-rb-yellow-100 px-0.5 text-inherit">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}
