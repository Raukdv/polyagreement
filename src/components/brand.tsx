import Link from "next/link";
import { Handshake } from "lucide-react";

export function Brand({ href, name }: { href: string; name: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <Handshake className="size-4" aria-hidden />
      </span>
      <span>{name}</span>
    </Link>
  );
}
