"use client";

import { UserX } from "lucide-react";
import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { deleteAccount } from "@/lib/actions/profile";
import { initialActionState } from "@/lib/types";

type Props = { lang: Locale; copy: Dictionary["profile"]["deleteAccount"]; cancelLabel: string };

/**
 * "Delete my account": a dialog that says what goes and asks to type a word
 * (works for Google-only accounts, which have no password).
 */
export function DeleteAccount({ lang, copy, cancelLabel }: Props) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [state, action] = useActionState(deleteAccount, initialActionState);
  useActionToast(state);
  const matches = typed.trim().toUpperCase() === copy.confirmWord;

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) setTyped("");
  }

  return (
    <section
      aria-labelledby="delete-account-title"
      className="flex flex-col gap-4 rounded-2xl border border-destructive/30 bg-card p-5 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <UserX className="size-4" aria-hidden />
        </span>
        <div>
          <h2 id="delete-account-title" className="font-medium">
            {copy.title}
          </h2>
          <p className="text-xs text-muted-foreground">{copy.hint}</p>
        </div>
      </div>
      <AlertDialog open={open} onOpenChange={changeOpen}>
        <AlertDialogTrigger
          render={
            <Button variant="destructive" size="sm" className="self-start">
              {copy.button}
            </Button>
          }
        />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{copy.dialogTitle}</AlertDialogTitle>
            <AlertDialogDescription>{copy.dialogDescription}</AlertDialogDescription>
          </AlertDialogHeader>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted-foreground">
            {copy.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">{copy.downloadFirst}</p>
          <form action={action} className="flex flex-col gap-4">
            <input type="hidden" name="lang" value={lang} />
            <div className="flex flex-col gap-2">
              <Label htmlFor="delete-account-confirm">{copy.confirmLabel}</Label>
              <Input
                id="delete-account-confirm"
                name="confirm"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
              <SubmitButton variant="destructive" disabled={!matches}>
                {copy.confirm}
              </SubmitButton>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
