"use client";

import { FileDown, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmAction } from "@/components/confirm-action";
import { EditSpaceForm } from "@/components/spaces/create-space-form";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { deleteSpace } from "@/lib/actions/spaces";
import { RAINBOW, hueFor } from "@/lib/rainbow";
import type { AgreementCategory, RelationshipType, SpaceKind } from "@/lib/types";
import { RelationshipTypeTags } from "@/components/spaces/relationship-type-tags";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  space: {
    id: string;
    name: string;
    description: string | null;
    kind: SpaceKind;
    relationship_types: RelationshipType[];
    custom_relationship_types: string[];
    categories: AgreementCategory[];
    safeWordsEnabled: boolean;
    hiddenCounts: Partial<Record<AgreementCategory, number>>;
    hiddenSafeWords: number;
  };
  isOwner: boolean;
  copy: {
    spaces: Dictionary["spaces"];
    categories: Dictionary["agreements"]["categories"];
    common: Dictionary["common"];
    pdf: Dictionary["pdf"];
  };
};

/** Space title and description; anyone can download the PDF, the owner can edit or delete it. */
export function SpaceHeader({ lang, space, isOwner, copy }: Props) {
  const [editing, setEditing] = useState(false);

  if (editing && isOwner) {
    return (
      <section aria-labelledby="edit-space-title" className="w-full max-w-2xl rounded-2xl border bg-card p-5 shadow-sm">
        <h1 id="edit-space-title" className="mb-4 text-lg font-semibold">
          {copy.spaces.editTitle}
        </h1>
        <EditSpaceForm
          lang={lang}
          spaceId={space.id}
          defaults={space}
          copy={copy.spaces}
          categoryCopy={copy.categories}
          common={copy.common}
          onDone={() => setEditing(false)}
        />
      </section>
    );
  }

  return (
    // On a phone the title, tags and description take the full width under the
    // avatar and the actions; from sm up they sit between them.
    <header className="grid grid-cols-[auto_1fr_auto] items-start gap-x-3 gap-y-3">
      <span
        aria-hidden
        className={cn(
          "col-start-1 row-start-1 flex size-12 shrink-0 items-center justify-center rounded-2xl text-xl font-semibold uppercase",
          RAINBOW[hueFor(space.id)].chip,
        )}
      >
        {space.name.slice(0, 1)}
      </span>
      <div className="col-span-3 row-start-2 flex min-w-0 flex-col gap-2 sm:col-span-1 sm:col-start-2 sm:row-start-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{space.name}</h1>
          <Badge variant="secondary" className="font-mono text-[0.7rem] uppercase">
            {copy.spaces.kinds[space.kind]}
          </Badge>
        </div>
        <RelationshipTypeTags
          types={space.relationship_types}
          custom={space.custom_relationship_types}
          copy={copy.spaces.relationshipTypes}
        />
        {space.description && (
          <p className="max-w-2xl text-sm whitespace-pre-line text-muted-foreground">{space.description}</p>
        )}
      </div>
      <div className="col-start-3 row-start-1 flex shrink-0 gap-1 self-center sm:self-start">
        {/* A plain link: the route answers with a file, not a page. */}
        <a
          href={`/${lang}/spaces/${space.id}/pdf`}
          download
          title={copy.pdf.download}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          <FileDown aria-hidden />
          <span className="sr-only sm:not-sr-only">{copy.pdf.download}</span>
        </a>
        {isOwner && (
          <>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={copy.spaces.edit}
              title={copy.spaces.edit}
              onClick={() => setEditing(true)}
            >
              <Pencil aria-hidden />
            </Button>
            <ConfirmAction
              action={deleteSpace}
              fields={{ lang, spaceId: space.id }}
              title={copy.spaces.deleteTitle}
              description={copy.spaces.deleteDescription}
              confirmLabel={copy.common.delete}
              cancelLabel={copy.common.cancel}
              trigger={
                <Button variant="ghost" size="icon-sm" aria-label={copy.common.delete} title={copy.common.delete}>
                  <Trash2 aria-hidden />
                </Button>
              }
            />
          </>
        )}
      </div>
    </header>
  );
}
