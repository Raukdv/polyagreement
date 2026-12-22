import Link from "next/link";
import { Handshake } from "lucide-react";

export function Brand({ href, name }: { href: string; name: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="flex size-8 items-center justify-center rounded-xl bg-rainbow-soft text-foreground shadow-sm ring-1 ring-black/5">
        <Handshake className="size-4" aria-hidden />
      </span>
      <span>{name}</span>
    </Link>
  );
}
