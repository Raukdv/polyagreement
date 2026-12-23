import { Crown, LogOut, UserMinus } from "lucide-react";
import { ConfirmAction } from "@/components/confirm-action";
import { AddMemberForm } from "@/components/spaces/add-member-form";
import { BondEditor } from "@/components/spaces/bond-editor";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { removeMember } from "@/lib/actions/spaces";
import { RAINBOW, hueFor } from "@/lib/rainbow";
import { displayName, type MemberBond, type SpaceMember } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  dict: Dictionary;
  spaceId: string;
  members: SpaceMember[];
  bonds: MemberBond[];
  currentUserId: string;
  isOwner: boolean;
};

function bondTypes(bond: MemberBond, copy: Dictionary["bonds"]) {
  return bond.types.map((key) => copy.labels[key] ?? key);
}

function BondChips({ bond, copy }: { bond: MemberBond; copy: Dictionary["bonds"] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {bond.label && (
        <span className="rounded-full bg-rb-violet-100 px-2 py-0.5 text-[11px] font-medium text-rb-violet-800">
          {bond.label}
        </span>
      )}
      {bondTypes(bond, copy).map((label) => (
        <span key={label} className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground">
          {label}
        </span>
      ))}
    </span>
  );
}

export function MembersPanel({ lang, dict, spaceId, members, bonds, currentUserId, isOwner }: Props) {
  const copy = dict.bonds;
  const memberIds = new Set(members.map((m) => m.user_id));
  const nameOf = new Map(members.map((m) => [m.user_id, displayName(m.profile)]));
  const isMember = memberIds.has(currentUserId);
  const visible = bonds.filter((b) => memberIds.has(b.user_a) && memberIds.has(b.user_b));
  const mine = (otherId: string) =>
    visible.find(
      (b) =>
        (b.user_a === currentUserId && b.user_b === otherId) || (b.user_b === currentUserId && b.user_a === otherId),
    );
  const others = visible.filter((b) => b.user_a !== currentUserId && b.user_b !== currentUserId);

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm">
      <h2 className="font-medium">
        {dict.members.title} <span className="text-muted-foreground">· {members.length}</span>
      </h2>

      <ul className="flex flex-col gap-2">
        {members.map((member) => {
          const isSelf = member.user_id === currentUserId;
          const isMemberOwner = member.role === "owner";
          const canRemove = !isMemberOwner && (isOwner || isSelf);
          const name = displayName(member.profile);
          const bond = isSelf ? undefined : mine(member.user_id);
          const iAmA = bond?.user_a === currentUserId;
          const myName = bond ? (iAmA ? bond.name_by_a : bond.name_by_b) : null;
          const theirName = bond ? (iAmA ? bond.name_by_b : bond.name_by_a) : null;

          return (
            <li key={member.user_id} className="flex items-start gap-3 rounded-xl bg-muted/50 px-3 py-2">
              <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-medium uppercase", RAINBOW[hueFor(member.user_id)].chip)}>
                {name.slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {name}
                  {isSelf && <span className="text-muted-foreground"> ({dict.members.you})</span>}
                </p>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  {isMemberOwner && <Crown className="size-3" aria-hidden />}
                  {isMemberOwner ? dict.spaces.owner : dict.spaces.member}
                </p>
                {bond && (
                  <div className="mt-1.5 flex flex-col gap-1">
                    <BondChips bond={bond} copy={copy} />
                    {(myName || theirName) && (
                      <p className="text-[11px] text-muted-foreground">
                        {[
                          myName && copy.youCall.replace("{name}", myName),
                          theirName && copy.callsYou.replace("{name}", theirName),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                )}
              </div>
              {!isSelf && isMember && (
                <BondEditor
                  lang={lang}
                  target={{ kind: "member", spaceId, otherId: member.user_id }}
                  otherName={name}
                  current={bond ? { types: bond.types, label: bond.label, myName } : null}
                  copy={copy}
                />
              )}
              {canRemove && (
                <ConfirmAction
                  action={removeMember}
                  fields={{ lang, spaceId, userId: member.user_id }}
                  title={isSelf ? dict.members.leaveTitle : dict.members.removeTitle}
                  description={isSelf ? dict.members.leaveDescription : dict.members.removeDescription}
                  confirmLabel={isSelf ? dict.members.leave : dict.members.remove}
                  cancelLabel={dict.common.cancel}
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={isSelf ? dict.members.leave : dict.members.remove}
                      title={isSelf ? dict.members.leave : dict.members.remove}
                    >
                      {isSelf ? <LogOut aria-hidden /> : <UserMinus aria-hidden />}
                    </Button>
                  }
                />
              )}
            </li>
          );
        })}
      </ul>

      {others.length > 0 && (
        <details className="group rounded-xl border px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium text-muted-foreground">
            {copy.othersTitle} <span>· {others.length}</span>
          </summary>
          <ul className="mt-2 flex flex-col gap-2">
            {others.map((b) => (
              <li key={`${b.user_a}-${b.user_b}`} className="flex flex-col gap-1">
                <p className="text-sm">
                  {nameOf.get(b.user_a)} <span className="text-muted-foreground">↔</span> {nameOf.get(b.user_b)}
                </p>
                <BondChips bond={b} copy={copy} />
              </li>
            ))}
          </ul>
        </details>
      )}

      {isOwner && <AddMemberForm lang={lang} spaceId={spaceId} copy={dict.members} />}
    </section>
  );
}
