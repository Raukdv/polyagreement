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

export type NegotiationStatus = "open" | "accepted" | "rejected" | "withdrawn";

export type NegotiationVote = {
  user_id: string;
  decision: "accept" | "reject";
  comment: string | null;
  created_at: string;
};

/** A proposal to change a negotiable agreement. Visible to its parties only. */
export type NegotiationRequest = {
  id: string;
  proposer_id: string;
  parent_id: string | null;
  proposed_title: string;
  proposed_description: string | null;
  reason: string | null;
  status: NegotiationStatus;
  created_at: string;
  resolved_at: string | null;
  votes: NegotiationVote[];
};

/** Only negotiable agreements can be negotiated. */
export function isNegotiable(category: AgreementCategory): boolean {
  return category === "negotiable";
}

/** An accepted negotiation: the agreement before and after. Visible to the whole space. */
export type NegotiationLogEntry = {
  id: string;
  agreement_id: string;
  agreement_title: string;
  proposer_id: string | null;
  old_title: string;
  old_description: string | null;
  new_title: string;
  new_description: string | null;
  accepted_by: string[];
  created_at: string;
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
  /** Latest negotiation request, if the current user is a party (RLS). */
  negotiation: NegotiationRequest | null;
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

export const NOTIFICATION_TYPES = [
  "space_added",
  "agreement_added",
  "base_added",
  "note_added",
  "negotiation_requested",
  "negotiation_accepted",
  "negotiation_rejected",
  "reminder",
] as const;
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
  /** Extra text (custom reminder title). */
  detail: string | null;
  count: number;
  read: boolean;
  createdAt: string;
};

export type NotificationFeed = {
  unread: number;
  items: AppNotification[];
};

export const REMINDER_FREQUENCIES = [7, 15, 30] as const;
export type ReminderFrequency = (typeof REMINDER_FREQUENCIES)[number];

/** The signed-in person's reminder for one space. */
export type SpaceReminder = {
  frequency_days: ReminderFrequency;
  /** Null: the default title ("Review agreements") in the reader's language. */
  title: string | null;
  /** Date (YYYY-MM-DD, UTC) of the next reminder. */
  next_run_on: string;
  last_sent_at: string | null;
};

export const REVIEW_ISSUE_TYPES = ["spelling", "clarity", "duplicate", "contradiction", "category"] as const;
export type ReviewIssueType = (typeof REVIEW_ISSUE_TYPES)[number];

/** Reviews a person can ask for in any rolling 24 hours (enforced in the database). */
export const REVIEWS_PER_DAY = 5;

/** A one-click correction of one field of one agreement. */
export type ReviewFix = {
  field: "title" | "details";
  /** The field as it was reviewed; the fix only applies while it is unchanged. */
  original: string;
  text: string;
};

export type ReviewIssue = {
  type: ReviewIssueType;
  /** Real agreement ids, already checked against the space. */
  agreementIds: string[];
  message: string;
  suggestion: string | null;
  /** Missing in reviews made before fixes existed. */
  fix?: ReviewFix | null;
};

export type ReviewResult = {
  summary: string;
  issues: ReviewIssue[];
  /** Agreements sent for review, and agreements in the space at that moment. */
  reviewed: number;
  total: number;
};

/** "Fix this agreement": the AI correction of one whole agreement. */
export type AgreementFix = {
  id: string;
  /** Hash of the agreement text it was made from; another hash means it changed. */
  content_hash: string;
  result: { agreementId: string; type: "spelling" | "clarity"; fixes: ReviewFix[] };
};

/** The signed-in person's latest finished review of a space. */
export type SpaceReview = {
  id: string;
  content_hash: string;
  lang: string;
  model: string | null;
  created_at: string;
  result: ReviewResult;
};

/** Most characters an agreement's details can have (form, actions, database). */
export const AGREEMENT_DETAILS_MAX = 4000;
/**
 * Details up to this length go whole into a space AI review, so its fixes
 * apply directly. Longer details are sent cut, and fixing them takes a
 * separate "Fix this agreement" request (one more daily review).
 */
export const AI_DETAILS_LIMIT = 500;
