import { Crown, LogOut, UserMinus } from "lucide-react";
import { ConfirmAction } from "@/components/confirm-action";
import { AddMemberForm } from "@/components/spaces/add-member-form";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { removeMember } from "@/lib/actions/spaces";
import { RAINBOW, hueFor } from "@/lib/rainbow";
import { displayName, type SpaceMember } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  dict: Dictionary;
  spaceId: string;
  members: SpaceMember[];
  currentUserId: string;
  isOwner: boolean;
};

export function MembersPanel({ lang, dict, spaceId, members, currentUserId, isOwner }: Props) {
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

          return (
            <li key={member.user_id} className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2">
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
              </div>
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

      {isOwner && <AddMemberForm lang={lang} spaceId={spaceId} copy={dict.members} />}
    </section>
  );
}
