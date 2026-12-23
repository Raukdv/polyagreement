import { Trash2, UserRound } from "lucide-react";
import { ConfirmAction } from "@/components/confirm-action";
import { BondEditor } from "@/components/spaces/bond-editor";
import { AddExternalForm, EditExternalForm } from "@/components/spaces/external-person-forms";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { deleteExternal } from "@/lib/actions/externals";
import { RAINBOW, hueFor } from "@/lib/rainbow";
import { displayName, EXTERNAL_PEOPLE_MAX, type ExternalPerson, type SpaceMember } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  dict: Dictionary;
  spaceId: string;
  externals: ExternalPerson[];
  members: SpaceMember[];
  currentUserId: string;
  isOwner: boolean;
};

/** People without an account who matter in the space, and each member's bond with them. */
export function ExternalPeoplePanel({ lang, dict, spaceId, externals, members, currentUserId, isOwner }: Props) {
  const copy = dict.externals;
  const nameOf = new Map(members.map((m) => [m.user_id, displayName(m.profile)]));
  const isMember = nameOf.has(currentUserId);
  const full = externals.length >= EXTERNAL_PEOPLE_MAX;

  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm">
      <div>
        <h2 className="font-medium">
          {copy.title} <span className="text-muted-foreground">· {externals.length}</span>
        </h2>
        <p className="text-xs text-muted-foreground">{copy.hint}</p>
      </div>

      {externals.length === 0 ? (
        <p className="text-sm text-muted-foreground">{copy.empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {externals.map((person) => {
            // Bonds of people who left the space are already gone (cascade).
            const bonds = person.bonds.filter((b) => nameOf.has(b.user_id));
            const mine = bonds.find((b) => b.user_id === currentUserId);
            const canManage = isMember && (person.created_by === currentUserId || isOwner);
            const addedBy = person.created_by ? nameOf.get(person.created_by) : undefined;

            return (
              <li key={person.id} className="flex items-start gap-3 rounded-xl border border-dashed px-3 py-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <UserRound className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{person.name}</p>
                  {person.note && <p className="text-xs whitespace-pre-line text-muted-foreground">{person.note}</p>}
                  {bonds.length > 0 && (
                    <ul className="mt-1.5 flex flex-col gap-1">
                      {bonds.map((b) => (
                        <li key={b.user_id} className="flex flex-wrap items-center gap-1 text-[11px]">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <span aria-hidden className={cn("size-1.5 rounded-full", RAINBOW[hueFor(b.user_id)].dot)} />
                            {nameOf.get(b.user_id)}
                          </span>
                          {b.types.map((key) => (
                            <span key={key} className="rounded-full border px-2 py-0.5 text-muted-foreground">
                              {dict.bonds.labels[key] ?? key}
                            </span>
                          ))}
                          {b.name && (
                            <span className="text-muted-foreground">· {copy.callsThem.replace("{name}", b.name)}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {addedBy && (
                    <p className="mt-1 text-[11px] text-muted-foreground/80">
                      {copy.addedBy.replace("{name}", addedBy)}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center">
                  {isMember && (
                    <BondEditor
                      lang={lang}
                      target={{ kind: "external", externalId: person.id }}
                      otherName={person.name}
                      current={mine ? { types: mine.types, label: null, myName: mine.name } : null}
                      copy={dict.bonds}
                    />
                  )}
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
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`${copy.delete}: ${person.name}`}
                            title={copy.delete}
                          >
                            <Trash2 aria-hidden />
                          </Button>
                        }
                      />
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {isMember &&
        (full ? (
          <p className="text-xs text-muted-foreground">
            {copy.limit.replace("{max}", String(EXTERNAL_PEOPLE_MAX))}
          </p>
        ) : (
          <AddExternalForm lang={lang} spaceId={spaceId} copy={copy} />
        ))}
    </section>
  );
}
