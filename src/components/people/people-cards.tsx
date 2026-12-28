import { Crown, LogOut, Trash2, UserMinus, UserRound } from "lucide-react";
import { ConfirmAction } from "@/components/confirm-action";
import { BondEditor } from "@/components/spaces/bond-editor";
import { PersonAvatar } from "@/components/person-avatar";
import { EditExternalForm } from "@/components/spaces/external-person-forms";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { deleteExternal } from "@/lib/actions/externals";
import { removeMember } from "@/lib/actions/spaces";
import { displayName, type BondType, type ExternalPerson, type MemberBond, type SpaceMember } from "@/lib/types";
import { cn } from "@/lib/utils";

/** One bond seen from a person's card. */
export type BondRow = {
  key: string;
  otherId: string;
  otherName: string;
  /** Chosen avatar of a member (null for external people or the automatic one). */
  otherAvatar: string | null;
  /** Their photo, if they chose their Google photo. */
  otherPhoto: string | null;
  otherIsExternal: boolean;
  label: string | null;
  types: BondType[];
  /** "Alex calls them «…»" lines for this bond. */
  names: string[];
  withMe: boolean;
};

function BondList({ rows, dict }: { rows: BondRow[]; dict: Dictionary }) {
  if (rows.length === 0) return <p className="text-xs text-muted-foreground">{dict.members.noBonds}</p>;

  return (
    <ul className="flex flex-col gap-1.5">
      {rows.map((row) => (
        <li
          key={row.key}
          className={cn("flex flex-col gap-1 rounded-lg px-2.5 py-2", row.withMe ? "bg-primary/5" : "bg-muted/50")}
        >
          <p className="flex items-center gap-1.5 text-xs font-medium">
            {row.otherIsExternal ? (
              <UserRound className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            ) : (
              <PersonAvatar userId={row.otherId} avatar={row.otherAvatar} photo={row.otherPhoto} className="size-4" />
            )}
            <span className="truncate">{row.otherName}</span>
            {row.withMe && <span className="shrink-0 font-normal text-primary">· {dict.members.withYou}</span>}
          </p>
          <div className="flex flex-wrap gap-1">
            {row.label && (
              <span className="rounded-full bg-rb-violet-100 px-2 py-0.5 text-[11px] font-medium text-rb-violet-800">
                {row.label}
              </span>
            )}
            {row.types.map((key) => (
              <span key={key} className="rounded-full border bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
                {dict.bonds.labels[key] ?? key}
              </span>
            ))}
          </div>
          {row.names.length > 0 && <p className="text-[11px] text-muted-foreground">{row.names.join(" · ")}</p>}
        </li>
      ))}
    </ul>
  );
}

export function MemberCard({
  lang,
  dict,
  spaceId,
  member,
  rows,
  myBond,
  currentUserId,
  isOwner,
}: {
  lang: Locale;
  dict: Dictionary;
  spaceId: string;
  member: SpaceMember;
  rows: BondRow[];
  /** The signed-in person's bond with this member, if any. */
  myBond: MemberBond | undefined;
  currentUserId: string;
  isOwner: boolean;
}) {
  const isSelf = member.user_id === currentUserId;
  const isMemberOwner = member.role === "owner";
  const canRemove = !isMemberOwner && (isOwner || isSelf);
  const name = displayName(member.profile);
  const myName = myBond ? (myBond.user_a === currentUserId ? myBond.name_by_a : myBond.name_by_b) : null;

  return (
    <article className="flex h-full flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm">
      <header className="flex items-start gap-3">
        <PersonAvatar
          userId={member.user_id}
          avatar={member.profile?.avatar}
          photo={member.profile?.photo_path}
          self={isSelf}
          className="size-10"
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium">
            {name}
            {isSelf && <span className="font-normal text-muted-foreground"> ({dict.members.you})</span>}
          </h3>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            {isMemberOwner && <Crown className="size-3" aria-hidden />}
            {isMemberOwner ? dict.spaces.owner : dict.spaces.member}
          </p>
        </div>
        <div className="flex shrink-0 items-center">
          {!isSelf && (
            <BondEditor
              lang={lang}
              target={{ kind: "member", spaceId, otherId: member.user_id }}
              otherName={name}
              current={myBond ? { types: myBond.types, label: myBond.label, myName } : null}
              copy={dict.bonds}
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
                  aria-label={isSelf ? dict.members.leave : `${dict.members.remove}: ${name}`}
                  title={isSelf ? dict.members.leave : dict.members.remove}
                >
                  {isSelf ? <LogOut aria-hidden /> : <UserMinus aria-hidden />}
                </Button>
              }
            />
          )}
        </div>
      </header>
      <BondList rows={rows} dict={dict} />
    </article>
  );
}

export function ExternalCard({
  lang,
  dict,
  person,
  rows,
  addedBy,
  currentUserId,
  isOwner,
}: {
  lang: Locale;
  dict: Dictionary;
  person: ExternalPerson;
  rows: BondRow[];
  addedBy: string | undefined;
  currentUserId: string;
  isOwner: boolean;
}) {
  const mine = person.bonds.find((b) => b.user_id === currentUserId);
  const canManage = person.created_by === currentUserId || isOwner;
  const copy = dict.externals;

  return (
    <article className="flex h-full flex-col gap-3 rounded-2xl border border-dashed bg-card p-4 shadow-sm">
      <header className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-dashed text-muted-foreground">
          <UserRound className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium">{person.name}</h3>
          <p className="text-xs text-muted-foreground">{dict.map.external}</p>
        </div>
        <div className="flex shrink-0 items-center">
          <BondEditor
            lang={lang}
            target={{ kind: "external", externalId: person.id }}
            otherName={person.name}
            current={mine ? { types: mine.types, label: null, myName: mine.name } : null}
            copy={dict.bonds}
          />
          {canManage && (
            <>
              <EditExternalForm lang={lang} person={person} copy={copy} />
              <ConfirmAction
                action={deleteExternal}
                fields={{ lang, externalId: person.id }}
                title={copy.deleteTitle.replace("{name}", person.name)}
                description={copy.deleteDescription}
                confirmLabel={copy.delete}
                cancelLabel={dict.common.cancel}
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label={`${copy.delete}: ${person.name}`} title={copy.delete}>
                    <Trash2 aria-hidden />
                  </Button>
                }
              />
            </>
          )}
        </div>
      </header>
      {person.note && <p className="text-sm whitespace-pre-line text-muted-foreground">{person.note}</p>}
      <BondList rows={rows} dict={dict} />
      {addedBy && (
        <p className="mt-auto text-[11px] text-muted-foreground/80">{copy.addedBy.replace("{name}", addedBy)}</p>
      )}
    </article>
  );
}
