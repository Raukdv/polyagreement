import Link from "next/link";
import { Handshake } from "lucide-react";

/** compact: on phones only the logo shows (the name stays for screen readers), so the app header fits. */
export function Brand({ href, name, compact = false }: { href: string; name: string; compact?: boolean }) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-2 font-semibold tracking-tight">
      <span className="flex size-8 items-center justify-center rounded-xl bg-rainbow-icon text-neutral-950 shadow-sm ring-1 ring-black/5">
        <Handshake className="size-4" aria-hidden />
      </span>
      <span className={compact ? "sr-only sm:not-sr-only" : undefined}>{name}</span>
    </Link>
  );
}
