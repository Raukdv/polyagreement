"use client";

import { useActionState, useState } from "react";
import { AVATAR_TILE, AvatarTile } from "@/components/person-avatar";
import { PhotoUpload } from "@/components/profile/photo-upload";
import { SubmitButton } from "@/components/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { copyGooglePhoto, removePhoto, updateAvatar } from "@/lib/actions/profile";
import { AVATAR_ANIMALS, avatarKey, personLook, type AvatarLook } from "@/lib/avatars";
import { RAINBOW_HUES } from "@/lib/rainbow";
import { initialActionState } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  userId: string;
  /** Saved choice, or null when the app derives it. Remount (key) when it changes. */
  avatar: string | null;
  /** Copy of their Google photo, shown instead of the animal. */
  photo: string | null;
  /** The account has a Google photo the app can copy. */
  googlePhoto: boolean;
  copy: Dictionary["avatar"];
  cancelLabel: string;
};

const OPTION =
  "peer-checked:ring-2 peer-checked:ring-primary peer-checked:ring-offset-2 peer-checked:ring-offset-card peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50";

/** Profile: a photo (uploaded or from Google), or an animal and a tone; or back to the automatic avatar. */
export function AvatarPicker({ lang, userId, avatar, photo, googlePhoto, copy, cancelLabel }: Props) {
  const saved = personLook(userId, avatar);
  const [look, setLook] = useState<AvatarLook>(saved);
  const [state, action] = useActionState(updateAvatar, initialActionState);
  useActionToast(state);
  const unchanged = avatar !== null && avatarKey(look) === avatar;

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <AvatarTile look={look} photo={photo} className="size-16" />
        <div className="min-w-0 flex-1">
          <h2 className="font-medium">{copy.title}</h2>
          <p className="text-xs text-muted-foreground">{copy.hint}</p>
          {avatar === null && !photo && <p className="mt-1 text-xs text-muted-foreground">{copy.automaticNote}</p>}
        </div>
      </div>

      <PhotoOptions lang={lang} active={photo !== null} canCopy={googlePhoto} copy={copy.photo} cancelLabel={cancelLabel} />

      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="avatar" value={avatarKey(look)} />

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">{copy.animal}</legend>
          <div className="grid grid-cols-7 gap-1.5 sm:w-fit sm:grid-cols-[repeat(7,3rem)] sm:gap-2">
            {AVATAR_ANIMALS.map((animal) => (
              <label key={animal} className="cursor-pointer" title={copy.animals[animal]}>
                <input
                  type="radio"
                  name="avatar_animal"
                  value={animal}
                  checked={look.animal === animal}
                  onChange={() => setLook((l) => ({ ...l, animal }))}
                  className="peer sr-only"
                />
                <AvatarTile look={{ animal, hue: look.hue }} className={cn("aspect-square size-auto w-full", OPTION)} />
                <span className="sr-only">{copy.animals[animal]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">{copy.tone}</legend>
          <div className="flex flex-wrap gap-2">
            {RAINBOW_HUES.map((hue) => (
              <label key={hue} className="cursor-pointer" title={copy.hues[hue]}>
                <input
                  type="radio"
                  name="avatar_tone"
                  value={hue}
                  checked={look.hue === hue}
                  onChange={() => setLook((l) => ({ ...l, hue }))}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className={cn("block size-8 rounded-full border border-black/6", AVATAR_TILE[hue], OPTION)}
                />
                <span className="sr-only">{copy.hues[hue]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {avatar !== null && (
            <SubmitButton
              variant="ghost"
              className="h-10"
              formAction={(formData) => {
                formData.set("avatar", "");
                action(formData);
              }}
            >
              {copy.useAutomatic}
            </SubmitButton>
          )}
          <SubmitButton className="h-10" disabled={unchanged}>
            {copy.save}
          </SubmitButton>
        </div>
      </form>
    </section>
  );
}

/** "Upload a photo", "Use my Google photo" / update it, and remove it (back to the animal). */
function PhotoOptions({
  lang,
  active,
  canCopy,
  copy,
  cancelLabel,
}: {
  lang: Locale;
  active: boolean;
  canCopy: boolean;
  copy: Dictionary["avatar"]["photo"];
  cancelLabel: string;
}) {
  const [copyState, copyAction] = useActionState(copyGooglePhoto, initialActionState);
  const [removeState, removeAction] = useActionState(removePhoto, initialActionState);
  useActionToast(copyState);
  useActionToast(removeState);

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-muted/40 p-4">
      <div>
        <h3 className="text-sm font-medium">{copy.title}</h3>
        <p className="text-xs text-muted-foreground">
          {active ? copy.activeNote : canCopy ? `${copy.hint} ${copy.googleHint}` : copy.hint}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <PhotoUpload lang={lang} active={active} copy={copy} cancelLabel={cancelLabel} />
        {canCopy && (
          <form action={copyAction}>
            <input type="hidden" name="lang" value={lang} />
            <SubmitButton variant="outline" size="sm">
              {active ? copy.update : copy.use}
            </SubmitButton>
          </form>
        )}
        {active && (
          <form action={removeAction}>
            <input type="hidden" name="lang" value={lang} />
            <SubmitButton variant="ghost" size="sm">
              {copy.remove}
            </SubmitButton>
          </form>
        )}
      </div>
    </div>
  );
}
