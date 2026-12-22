export const AGREEMENT_CATEGORIES = ["base", "negotiable", "non_negotiable", "boundary"] as const;
export type AgreementCategory = (typeof AGREEMENT_CATEGORIES)[number];

/** URL segment for each category (/[lang]/spaces/[spaceId]/[category]). */
const CATEGORY_SLUGS: Record<AgreementCategory, string> = {
  base: "base",
  negotiable: "negotiable",
  non_negotiable: "non-negotiable",
  boundary: "boundaries",
};

export function categorySlug(category: AgreementCategory): string {
  return CATEGORY_SLUGS[category];
}

export function categoryFromSlug(slug: string): AgreementCategory | null {
  return AGREEMENT_CATEGORIES.find((c) => CATEGORY_SLUGS[c] === slug) ?? null;
}

export const SPACE_KINDS = ["relationship", "professional", "other"] as const;
export type SpaceKind = (typeof SPACE_KINDS)[number];

export type ProfileSummary = {
  first_name: string | null;
  last_name: string | null;
  email: string | null;
};

export type ProfileSettings = ProfileSummary & {
  preferred_language: "es" | "en";
  /** New email waiting for confirmation, if any. */
  pending_email: string | null;
};

export type SpaceSummary = {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  kind: SpaceKind;
  membersCount: number;
  agreementsCount: number;
};

export type SpaceMember = {
  user_id: string;
  role: "owner" | "member";
  profile: ProfileSummary | null;
};

export type AgreementParticipant = {
  user_id: string;
  profile: ProfileSummary | null;
};

/** Base agreements apply to the whole space; the rest involve specific people. */
export function takesParticipants(category: AgreementCategory): boolean {
  return category !== "base";
}

export type AgreementNote = {
  id: string;
  agreement_id: string;
  author_id: string;
  body: string;
  is_private: boolean;
  created_at: string;
  updated_at: string;
  author: ProfileSummary | null;
};

export type Agreement = {
  id: string;
  space_id: string;
  author_id: string;
  category: AgreementCategory;
  title: string;
  description: string | null;
  updated_at: string;
  author: ProfileSummary | null;
  /** People involved besides the author. Always empty for base agreements. */
  participants: AgreementParticipant[];
  /** Only the notes the current user may read (RLS). */
  notes: AgreementNote[];
};

export type SpaceDetail = Omit<SpaceSummary, "membersCount" | "agreementsCount"> & {
  members: SpaceMember[];
  agreements: Agreement[];
};

/** Result returned by every Server Action used with useActionState. */
export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  /** Changes on every response so the client can react to repeated results. */
  id?: number;
};

export const initialActionState: ActionState = { status: "idle" };

export function displayName(profile: ProfileSummary | null | undefined): string {
  if (!profile) return "—";
  const full = [profile.first_name, profile.last_name].filter(Boolean).join(" ").trim();
  if (full) return full;
  return profile.email?.split("@")[0] ?? "—";
}

export const NOTIFICATION_TYPES = ["space_added", "agreement_added", "base_added", "note_added"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** One notification, ready for the bell (names resolved, no emails). */
export type AppNotification = {
  id: string;
  type: NotificationType;
  spaceId: string;
  spaceName: string;
  agreementId: string | null;
  agreementTitle: string | null;
  agreementCategory: AgreementCategory | null;
  actorName: string | null;
  count: number;
  read: boolean;
  createdAt: string;
};

export type NotificationFeed = {
  unread: number;
  items: AppNotification[];
};
