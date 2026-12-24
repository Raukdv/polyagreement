"use client";

import { Link2, Unlink } from "lucide-react";
import { useActionState, useId, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { removeBond, setBond } from "@/lib/actions/bonds";
import { removeExternalBond, setExternalBond } from "@/lib/actions/externals";
import {
  BOND_GROUPS,
  BOND_TEXT_MAX,
  BOND_TYPES_MAX,
  bondTypeBlocked,
  bondTypesPowerGap,
  initialActionState,
  type BondType,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  /** Another member (shared bond with a label) or an external person (only my own bond). */
  target: { kind: "member"; spaceId: string; otherId: string } | { kind: "external"; externalId: string };
  otherName: string;
  /** Current bond with this person, seen from the signed-in side. */
  current: { types: BondType[]; label: string | null; myName: string | null } | null;
  copy: Dictionary["bonds"];
};

/** Popover to set, change or remove the bond with another member or an external person. */
export function BondEditor({ lang, target, otherName, current, copy }: Props) {
  const [open, setOpen] = useState(false);
  const [types, setTypes] = useState<BondType[]>(current?.types ?? []);
  const labelId = useId();
  const nameId = useId();
  const isMember = target.kind === "member";
  const [saveState, saveAction] = useActionState(isMember ? setBond : setExternalBond, initialActionState);
  const [removeState, removeAction] = useActionState(isMember ? removeBond : removeExternalBond, initialActionState);
  useActionToast(saveState, () => setOpen(false));
  useActionToast(removeState, () => setOpen(false));

  const full = types.length >= BOND_TYPES_MAX;
  const toggle = (key: BondType) =>
    setTypes((list) =>
      list.includes(key) ? list.filter((k) => k !== key) : full || bondTypeBlocked(key, list) ? list : [...list, key],
    );
  // Kin and intimate types never go together: say why some chips are off.
  const kinRule = BOND_GROUPS.some((g) => g.keys.some((key) => bondTypeBlocked(key, types)));
  const powerGap = bondTypesPowerGap(types);

  const onOpenChange = (next: boolean) => {
    // Start from the saved bond each time it opens.
    if (next) setTypes(current?.types ?? []);
    setOpen(next);
  };

  const action = current ? copy.edit : copy.set;

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label={`${action}: ${otherName}`} title={action}>
            <Link2 aria-hidden />
          </Button>
        }
      />
      <PopoverContent align="end" className="flex max-h-[70vh] w-80 flex-col gap-3 overflow-y-auto">
        <PopoverTitle className="text-sm">{copy.editWith.replace("{name}", otherName)}</PopoverTitle>

        <form action={saveAction} className="flex flex-col gap-3">
          <TargetFields lang={lang} target={target} />
          {types.map((key) => (
            <input key={key} type="hidden" name="types" value={key} />
          ))}

          <fieldset className="flex flex-col gap-2">
            <legend className="text-xs font-medium">{copy.typesLabel}</legend>
            <p className="text-xs text-muted-foreground">
              {copy.typesHint.replace("{max}", String(BOND_TYPES_MAX))} · {types.length}/{BOND_TYPES_MAX}
            </p>
            {kinRule && <p className="text-xs text-muted-foreground">{copy.kinRule}</p>}
            {BOND_GROUPS.map((g) => (
              <div key={g.group} className="flex flex-col gap-1">
                <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  {copy.groups[g.group]}
                </p>
                <div className="flex flex-wrap gap-1">
                  {g.keys.map((key) => {
                    const selected = types.includes(key);
                    const blocked = bondTypeBlocked(key, types);
                    const disabled = !selected && (full || blocked);
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={selected}
                        disabled={disabled}
                        title={blocked ? copy.kinConflict : undefined}
                        onClick={() => toggle(key)}
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-xs transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                          selected
                            ? "border-primary bg-primary/10 text-primary"
                            : disabled
                              ? "cursor-not-allowed text-muted-foreground/50"
                              : "text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                        )}
                      >
                        {copy.labels[key]}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {powerGap && (
              <p role="note" className="rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs text-muted-foreground">
                {copy.powerNote}
              </p>
            )}
          </fieldset>

          {isMember && (
            <div className="flex flex-col gap-1">
              <label htmlFor={labelId} className="text-xs font-medium">
                {copy.labelField}
              </label>
              <Input
                id={labelId}
                name="label"
                maxLength={BOND_TEXT_MAX}
                defaultValue={current?.label ?? ""}
                placeholder={copy.labelPlaceholder}
                className="h-8"
              />
            </div>
          )}
          <div className="flex flex-col gap-1">
            <label htmlFor={nameId} className="text-xs font-medium">
              {copy.myNameField.replace("{name}", otherName)}
            </label>
            <Input
              id={nameId}
              name="myName"
              maxLength={BOND_TEXT_MAX}
              defaultValue={current?.myName ?? ""}
              placeholder={copy.myNamePlaceholder}
              className="h-8"
            />
          </div>

          <SubmitButton size="sm" disabled={types.length === 0}>
            {copy.save}
          </SubmitButton>
        </form>

        {current && (
          <form action={removeAction}>
            <TargetFields lang={lang} target={target} />
            <SubmitButton size="sm" variant="ghost" className="w-full text-destructive">
              <Unlink aria-hidden />
              {copy.remove}
            </SubmitButton>
          </form>
        )}
        {isMember && <p className="text-xs text-muted-foreground">{copy.onlyTheTwo}</p>}
      </PopoverContent>
    </Popover>
  );
}

function TargetFields({ lang, target }: { lang: Locale; target: Props["target"] }) {
  return (
    <>
      <input type="hidden" name="lang" value={lang} />
      {target.kind === "member" ? (
        <>
          <input type="hidden" name="spaceId" value={target.spaceId} />
          <input type="hidden" name="otherId" value={target.otherId} />
        </>
      ) : (
        <input type="hidden" name="externalId" value={target.externalId} />
      )}
    </>
  );
}
