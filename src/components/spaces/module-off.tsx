import { ArrowLeft, EyeOff } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";

/**
 * Page of something the space turned off (a category, safe words, or a tool
 * that needs one): nothing is lost, and only the owner can turn it back on.
 */
export function ModuleOff({
  spaceHref,
  spaceName,
  title,
  isOwner,
  copy,
}: {
  spaceHref: string;
  spaceName: string;
  title: string;
  isOwner: boolean;
  copy: Dictionary["spaces"]["modules"];
}) {
  return (
    <>
      <Link
        href={spaceHref}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-fit max-w-full text-muted-foreground")}
      >
        <ArrowLeft aria-hidden />
        <span className="truncate">{spaceName}</span>
      </Link>
      <section className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <EyeOff className="size-6" aria-hidden />
        </span>
        <h1 className="max-w-md text-lg font-semibold text-balance">{title}</h1>
        <p className="max-w-md text-sm text-muted-foreground">{isOwner ? copy.offOwner : copy.offMember}</p>
        <Link href={spaceHref} className={buttonVariants({ variant: "outline", size: "sm" })}>
          {copy.offBack}
        </Link>
      </section>
    </>
  );
}
