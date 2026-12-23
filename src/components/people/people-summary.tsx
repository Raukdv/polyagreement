import { ArrowRight, Crown, UserRound } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { RAINBOW, hueFor } from "@/lib/rainbow";
import { displayName, type SpaceDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Compact "People" card on the space page; everything is managed on the people page. */
export function PeopleSummary({
  lang,
  dict,
  space,
  currentUserId,
}: {
  lang: Locale;
  dict: Dictionary;
  space: Pick<SpaceDetail, "id" | "members" | "bonds" | "externals">;
  currentUserId: string;
}) {
  const href = `/${lang}/spaces/${space.id}/people`;
  const members = [...space.members].sort(
    (a, b) =>
      Number(b.user_id === currentUserId) - Number(a.user_id === currentUserId) ||
      Number(b.role === "owner") - Number(a.role === "owner"),
  );
  const myBond = (otherId: string) =>
    space.bonds.find(
      (b) =>
        (b.user_a === currentUserId && b.user_b === otherId) || (b.user_b === currentUserId && b.user_a === otherId),
    );
  const externals = space.externals.length;

  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm">
      <h2 className="font-medium">
        {dict.members.title} <span className="text-muted-foreground">· {space.members.length}</span>
      </h2>
      <ul className="flex flex-col gap-1.5">
        {members.map((member) => {
          const isSelf = member.user_id === currentUserId;
          const name = displayName(member.profile);
          const bond = isSelf ? undefined : myBond(member.user_id);
          const first = bond ? (bond.label ?? dict.bonds.labels[bond.types[0]]) : null;
          const more = bond ? bond.types.length - (bond.label ? 0 : 1) : 0;
          return (
            <li key={member.user_id} className="flex items-center gap-2.5">
              <span
                aria-hidden
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium uppercase",
                  RAINBOW[hueFor(member.user_id)].chip,
                )}
              >
                {name.slice(0, 1)}
              </span>
              <span className="flex min-w-0 flex-1 items-center gap-1 text-sm">
                <span className="truncate">{name}</span>
                {isSelf && <span className="shrink-0 text-muted-foreground">({dict.members.you})</span>}
                {member.role === "owner" && (
                  <Crown className="size-3 shrink-0 text-muted-foreground" aria-label={dict.spaces.owner} />
                )}
              </span>
              {first && (
                <span className="max-w-[45%] shrink-0 truncate rounded-full bg-rb-violet-100 px-2 py-0.5 text-[11px] text-rb-violet-800">
                  {first}
                  {more > 0 ? ` +${more}` : ""}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {externals > 0 && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <UserRound className="size-3.5" aria-hidden />
          {externals === 1 ? dict.members.externalsOne : dict.members.externalsCount.replace("{n}", String(externals))}
        </p>
      )}
      <Link
        href={href}
        className="group flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition outline-none hover:border-rb-orange-300 hover:bg-rb-orange-50 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {dict.members.manage}
        <ArrowRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </section>
  );
}
