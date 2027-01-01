import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import type { Locale } from "@/i18n/config";
import { needsConsent } from "@/lib/consent";
import { googlePhotoSource } from "@/lib/photo-storage";
import { createClient } from "@/lib/supabase/server";
import type {
  ConversationPrep,
  PendingRound,
  RoundAnswerValue,
  SpaceRound,
  Agreement,
  AgreementCategory,
  AgreementHistoryEvent,
  AgreementNote,
  AppNotification,
  IncomingInvitation,
  InviteLinkInfo,
  NegotiationLogEntry,
  NegotiationRequest,
  NegotiationVote,
  NotificationFeed,
  NotificationType,
  PendingForMe,
  PendingItem,
  PendingNotes,
  SpaceReminder,
  SpaceReview,
  AgreementFix,
  AgreementLink,
  AgreementLinkKind,
  AgreementParticipant,
  AgreementValueTag,
  BondType,
  ExternalBond,
  ExternalPerson,
  MemberBond,
  PrincipleStance,
  SpaceValueTag,
  ValuesReview,
  ProfileSettings,
  ProfileSummary,
  SafeWord,
  SpaceDetail,
  SpaceInvitation,
  SpaceKind,
  SpaceMember,
  SpaceNote,
  SpaceSummary,
  TourState,
} from "@/lib/types";
import { displayName, NOTE_COLORS, reviewedByAuthor, ROUND_ANSWERS, spaceCategories } from "@/lib/types";

/**
 * Data Access Layer. Every read goes through the signed-in user's Supabase
 * session, so RLS decides what is visible.
 */

export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  return { supabase, userId: userId ?? null };
});

/** Sign-in methods that prove control of the account email. */
const EMAIL_LINK_METHODS = new Set(["recovery", "otp", "magiclink"]);
const EMAIL_LINK_MAX_AGE_SECONDS = 60 * 60;
/** "Continue with Google" (and any other OAuth provider). */
const OAUTH_METHODS = new Set(["oauth"]);
/** How long after signing in with Google a password can be created. */
export const OAUTH_REAUTH_MAX_AGE_SECONDS = 10 * 60;

/** True when the session's signed `amr` claim has one of these methods, used in the last maxAge seconds. */
async function hasRecentSignIn(methods: ReadonlySet<string>, maxAgeSeconds: number): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const amr = (data?.claims?.amr ?? []) as { method?: string; timestamp?: number }[];
  const now = Math.floor(Date.now() / 1000);
  return amr.some(
    (entry) =>
      entry.method !== undefined &&
      methods.has(entry.method) &&
      typeof entry.timestamp === "number" &&
      now - entry.timestamp < maxAgeSeconds,
  );
}

/**
 * True when the current session was opened from an email link (password
 * recovery) in the last hour. Read from the signed JWT `amr` claim, so it
 * cannot be faked from the browser. Lets /reset-password set a new password
 * without asking for the old one, but only after proving email access.
 */
export async function hasRecentEmailLinkLogin(): Promise<boolean> {
  return hasRecentSignIn(EMAIL_LINK_METHODS, EMAIL_LINK_MAX_AGE_SECONDS);
}

/**
 * True when the session was opened with Google in the last 10 minutes. A
 * Google-only account can create a password then: a stolen, older session
 * alone cannot add one.
 */
export async function hasRecentGoogleLogin(): Promise<boolean> {
  return hasRecentSignIn(OAUTH_METHODS, OAUTH_REAUTH_MAX_AGE_SECONDS);
}

/**
 * Whether the signed-in account has a password (Google-only accounts have
 * none). Before the migration that adds the check, answers true, which keeps
 * the usual "change password" form.
 */
export const getHasPassword = cache(async (lang: Locale): Promise<boolean> => {
  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.rpc("my_account_has_password");
  if (error) return true;
  return data !== false;
});

export async function requireUser(lang: Locale) {
  const { supabase, userId } = await getSession();
  if (!userId) redirect(`/${lang}/login`);
  return { supabase, userId };
}

/** Whether the signed-in person still has to accept the current terms and privacy policy. */
export const getNeedsConsent = cache(async (lang: Locale): Promise<boolean> => {
  const { supabase, userId } = await requireUser(lang);
  return needsConsent(supabase, userId);
});

export async function getMyProfile(lang: Locale): Promise<ProfileSummary & { id: string }> {
  const { supabase, userId } = await requireUser(lang);
  const { data } = await supabase
    .from("profiles")
    .select("first_name, last_name, email, avatar, photo_path")
    .eq("id", userId)
    .maybeSingle();
  return {
    ...(data ?? { first_name: null, last_name: null, email: null, avatar: null, photo_path: null }),
    id: userId,
  };
}

export async function getProfileSettings(lang: Locale): Promise<ProfileSettings> {
  const { supabase, userId } = await requireUser(lang);
  const [{ data, error }, { data: auth }, hasPassword, recentGoogle] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, first_name, last_name, email, avatar, photo_path, preferred_language")
      .eq("id", userId)
      .single(),
    supabase.auth.getUser(),
    getHasPassword(lang),
    hasRecentGoogleLogin(),
  ]);
  if (error || !data) throw new Error(error?.message ?? "Profile not found");
  return {
    ...(data as Omit<ProfileSettings, "pending_email" | "has_password" | "recent_google_sign_in" | "google_photo">),
    pending_email: auth.user?.new_email ?? null,
    has_password: hasPassword,
    recent_google_sign_in: recentGoogle,
    google_photo: auth.user ? googlePhotoSource(auth.user) !== null : false,
  };
}

/** Embedded many-to-one rows come back as an object; accepts an array too, to be safe. */
function one<T>(value: unknown): T | null {
  if (Array.isArray(value)) return (value[0] as T) ?? null;
  return (value as T) ?? null;
}

export async function getSpaces(lang: Locale): Promise<SpaceSummary[]> {
  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("spaces")
    .select(
      "id, owner_id, name, description, kind, relationship_types, custom_relationship_types, categories, safe_words_enabled, space_members!space_members_space_id_fkey(count), agreements(category)",
    )
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const categories = spaceCategories(row.categories);
    return {
      id: row.id,
      owner_id: row.owner_id,
      name: row.name,
      description: row.description,
      kind: row.kind as SpaceKind,
      relationship_types: (row.relationship_types ?? []) as SpaceSummary["relationship_types"],
      custom_relationship_types: row.custom_relationship_types ?? [],
      categories,
      safeWordsEnabled: row.safe_words_enabled ?? true,
      membersCount: row.space_members?.[0]?.count ?? 0,
      // Only the categories in use count (the rest are hidden).
      agreementsCount: (row.agreements ?? []).filter((a) => categories.includes(a.category as AgreementCategory)).length,
    };
  });
}

export async function getSpace(lang: Locale, spaceId: string): Promise<SpaceDetail> {
  if (!z.uuid().safeParse(spaceId).success) notFound();
  const { supabase } = await requireUser(lang);

  const { data: space, error } = await supabase
    .from("spaces")
    .select(
      `id, owner_id, name, description, kind, relationship_types, custom_relationship_types, categories, safe_words_enabled,
       space_members!space_members_space_id_fkey ( user_id, role, created_at, profiles ( first_name, last_name, email, avatar, photo_path ) ),
       agreements ( id, space_id, author_id, category, title, description, needs, visibility, created_at, updated_at,
                    review_on, is_trial, review_pending,
                    profiles!agreements_author_id_fkey ( first_name, last_name, email, avatar, photo_path ),
                    agreement_participants ( user_id, created_at, profiles ( first_name, last_name, email, avatar, photo_path ) ),
                    agreement_notes ( id, agreement_id, author_id, body, is_private, created_at, updated_at,
                                      profiles ( first_name, last_name, email, avatar, photo_path ) ),
                    negotiation_requests ( id, proposer_id, parent_id, proposed_title, proposed_description, proposed_needs,
                                           reason, status, created_at, resolved_at,
                                           negotiation_votes ( user_id, decision, comment, created_at ) ),
                    agreement_value_tags ( id, catalog_key, custom_tag_id, created_at ),
                    principle_stances ( user_id, stance, comment, updated_at ),
                    agreement_external_people ( external_id, created_at ),
                    agreement_confirmations ( user_id ),
                    agreement_safe_words ( safe_word_id, created_by ) ),
       space_value_tags ( id, label, created_by, created_at ),
       member_bonds ( user_a, user_b, types, label, name_by_a, name_by_b, updated_at ),
       external_people ( id, name, note, created_by, created_at,
                         external_bonds ( user_id, types, name, created_at ) ),
       agreement_links ( id, from_id, to_id, kind, created_by, created_at ),
       safe_words ( id, word, detail, created_by, created_at )`,
    )
    .eq("id", spaceId)
    .order("created_at", { referencedTable: "space_members", ascending: true })
    .order("created_at", { referencedTable: "agreements", ascending: true })
    .order("created_at", { referencedTable: "agreements.agreement_participants", ascending: true })
    .order("created_at", { referencedTable: "agreements.agreement_notes", ascending: true })
    .order("created_at", { referencedTable: "agreements.agreement_value_tags", ascending: true })
    .order("created_at", { referencedTable: "space_value_tags", ascending: true })
    .order("created_at", { referencedTable: "external_people", ascending: true })
    .order("created_at", { referencedTable: "external_people.external_bonds", ascending: true })
    .order("created_at", { referencedTable: "agreements.agreement_external_people", ascending: true })
    .order("created_at", { referencedTable: "agreement_links", ascending: true })
    .order("created_at", { referencedTable: "safe_words", ascending: true })
    // Only the latest request per agreement (open, or the last one closed).
    .order("created_at", { referencedTable: "agreements.negotiation_requests", ascending: false })
    .limit(1, { referencedTable: "agreements.negotiation_requests" })
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!space) notFound();

  const members: SpaceMember[] = (space.space_members ?? []).map((m) => ({
    user_id: m.user_id,
    role: m.role as SpaceMember["role"],
    profile: one<ProfileSummary>(m.profiles),
  }));

  const categories = spaceCategories(space.categories);
  const safeWordsEnabled = space.safe_words_enabled ?? true;

  const allAgreements: Agreement[] = (space.agreements ?? []).map((a) => ({
    id: a.id,
    space_id: a.space_id,
    author_id: a.author_id,
    category: a.category as Agreement["category"],
    title: a.title,
    description: a.description,
    needs: a.needs,
    visibility: a.visibility === "involved" ? "involved" : "space",
    updated_at: a.updated_at,
    author: one<ProfileSummary>(a.profiles),
    participants: (a.agreement_participants ?? []).map(
      (p): AgreementParticipant => ({ user_id: p.user_id, profile: one<ProfileSummary>(p.profiles) }),
    ),
    // RLS already hides notes the user may not read.
    notes: (a.agreement_notes ?? []).map(
      (n): AgreementNote => ({
        id: n.id,
        agreement_id: n.agreement_id,
        author_id: n.author_id,
        body: n.body,
        is_private: n.is_private,
        created_at: n.created_at,
        updated_at: n.updated_at,
        author: one<ProfileSummary>(n.profiles),
      }),
    ),
    negotiation: toNegotiation(a.negotiation_requests),
    valueTags: (a.agreement_value_tags ?? []).map(
      (v): AgreementValueTag => ({
        id: v.id,
        catalog_key: v.catalog_key as AgreementValueTag["catalog_key"],
        custom_tag_id: v.custom_tag_id,
      }),
    ),
    stances: (a.principle_stances ?? []).map(
      (s): PrincipleStance => ({
        user_id: s.user_id,
        stance: s.stance as PrincipleStance["stance"],
        comment: s.comment,
        updated_at: s.updated_at,
      }),
    ),
    externalIds: (a.agreement_external_people ?? []).map((e) => e.external_id),
    confirmedBy: (a.agreement_confirmations ?? []).map((c) => c.user_id),
    safeWords: (a.agreement_safe_words ?? []).map((w) => ({ safeWordId: w.safe_word_id, createdBy: w.created_by })),
    reviewOn: a.review_on,
    isTrial: a.is_trial,
    reviewPending: a.review_pending,
  }));

  // Categories the space turned off are hidden, not deleted: every page and
  // tool reads from here, so they all see the same thing.
  const agreements: Agreement[] = [];
  const hiddenCounts: SpaceDetail["hiddenCounts"] = {};
  for (const agreement of allAgreements) {
    if (categories.includes(agreement.category)) {
      agreements.push(safeWordsEnabled ? agreement : { ...agreement, safeWords: [] });
    } else {
      hiddenCounts[agreement.category] = (hiddenCounts[agreement.category] ?? 0) + 1;
    }
  }
  const shown = new Set(agreements.map((a) => a.id));
  const safeWordRows = space.safe_words ?? [];

  return {
    id: space.id,
    owner_id: space.owner_id,
    name: space.name,
    description: space.description,
    kind: space.kind as SpaceKind,
    relationship_types: (space.relationship_types ?? []) as SpaceDetail["relationship_types"],
    custom_relationship_types: space.custom_relationship_types ?? [],
    categories,
    safeWordsEnabled,
    members,
    agreements,
    hiddenCounts,
    hiddenSafeWords: safeWordsEnabled ? 0 : safeWordRows.length,
    valueTags: (space.space_value_tags ?? []).map(
      (t): SpaceValueTag => ({ id: t.id, label: t.label, created_by: t.created_by }),
    ),
    externals: (space.external_people ?? []).map(
      (e): ExternalPerson => ({
        id: e.id,
        name: e.name,
        note: e.note,
        created_by: e.created_by,
        bonds: (e.external_bonds ?? []).map(
          (b): ExternalBond => ({ user_id: b.user_id, types: (b.types ?? []) as BondType[], name: b.name }),
        ),
      }),
    ),
    bonds: (space.member_bonds ?? []).map(
      (b): MemberBond => ({
        user_a: b.user_a,
        user_b: b.user_b,
        types: (b.types ?? []) as MemberBond["types"],
        label: b.label,
        name_by_a: b.name_by_a,
        name_by_b: b.name_by_b,
        updated_at: b.updated_at,
      }),
    ),
    links: (space.agreement_links ?? [])
      .filter((l) => shown.has(l.from_id) && shown.has(l.to_id))
      .map(
      (l): AgreementLink => ({
        id: l.id,
        from_id: l.from_id,
        to_id: l.to_id,
        kind: l.kind as AgreementLinkKind,
        created_by: l.created_by,
      }),
    ),
    safeWords: (safeWordsEnabled ? safeWordRows : []).map(
      (w): SafeWord => ({
        id: w.id,
        word: w.word,
        detail: w.detail,
        created_by: w.created_by,
        created_at: w.created_at,
      }),
    ),
  };
}

/** As read from the database: status and decision are text columns with a check. */
type NegotiationRow = Omit<NegotiationRequest, "votes" | "status"> & {
  status: string;
  negotiation_votes: (Omit<NegotiationVote, "decision"> & { decision: string })[] | null;
};

function toNegotiation(rows: NegotiationRow[] | null | undefined): NegotiationRequest | null {
  const row = rows?.[0];
  if (!row) return null;
  const { negotiation_votes, ...rest } = row;
  return {
    ...rest,
    status: rest.status as NegotiationRequest["status"],
    votes: [...(negotiation_votes ?? [])]
      .map((vote) => ({ ...vote, decision: vote.decision as NegotiationVote["decision"] }))
      .sort((x, y) => x.created_at.localeCompare(y.created_at)),
  };
}

/**
 * Accepted negotiations of a space, newest first ("Negotiated" section).
 * RLS: members who can see the agreement.
 */
export async function getNegotiationLog(lang: Locale, spaceId: string): Promise<NegotiationLogEntry[]> {
  if (!z.uuid().safeParse(spaceId).success) notFound();
  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("negotiation_log")
    .select(
      `id, agreement_id, proposer_id, old_title, old_description, old_needs, new_title, new_description, new_needs,
       accepted_by, created_at, agreements ( title )`,
    )
    .eq("space_id", spaceId)
    .order("created_at", { ascending: false })
    .overrideTypes<(Omit<NegotiationLogEntry, "agreement_title"> & { agreements: { title: string } | null })[], { merge: false }>();

  if (error) throw new Error(error.message);
  return (data ?? []).map(({ agreements, ...entry }) => ({
    ...entry,
    agreement_title: agreements?.title ?? entry.new_title,
  }));
}

/**
 * Notes of a space the signed-in person can read (RLS), pinned first, then
 * newest first; replies oldest first.
 */
export const getSpaceNotes = cache(async (lang: Locale, spaceId: string): Promise<SpaceNote[]> => {
  if (!z.uuid().safeParse(spaceId).success) notFound();
  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("space_notes")
    .select(
      `id, author_id, body, visibility, color, pinned, created_at, edited_at,
       space_note_participants ( user_id ),
       space_note_agreements ( agreement_id ),
       space_note_replies ( id, author_id, body, created_at )`,
    )
    .eq("space_id", spaceId)
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id,
    authorId: row.author_id,
    body: row.body,
    visibility: row.visibility === "involved" ? "involved" : "space",
    color: (NOTE_COLORS as readonly string[]).includes(row.color) ? (row.color as SpaceNote["color"]) : "yellow",
    pinned: row.pinned,
    createdAt: row.created_at,
    editedAt: row.edited_at,
    participantIds: row.space_note_participants.map((p) => p.user_id),
    agreementIds: row.space_note_agreements.map((l) => l.agreement_id),
    replies: [...row.space_note_replies]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((r) => ({ id: r.id, authorId: r.author_id, body: r.body, createdAt: r.created_at })),
  }));
});

/** The signed-in person's reminder for a space, or null when it is off. */
export async function getMyReminder(lang: Locale, spaceId: string): Promise<SpaceReminder | null> {
  if (!z.uuid().safeParse(spaceId).success) notFound();
  const { supabase, userId } = await requireUser(lang);
  const { data, error } = await supabase
    .from("space_reminders")
    .select("frequency_days, title, next_run_on, last_sent_at")
    .eq("space_id", spaceId)
    .eq("user_id", userId)
    .maybeSingle()
    .overrideTypes<SpaceReminder | null, { merge: false }>();
  if (error) throw new Error(error.message);
  return data;
}

/**
 * The signed-in person's latest finished AI review of a space and how many
 * reviews they have left in the rolling 24 hours.
 */
export async function getMyReview(
  lang: Locale,
  spaceId: string,
): Promise<{ review: SpaceReview | null; left: number; agreementFixes: AgreementFix[] }> {
  if (!z.uuid().safeParse(spaceId).success) notFound();
  const { supabase, userId } = await requireUser(lang);
  const [{ data, error }, { data: left, error: leftError }, { data: fixes, error: fixesError }] = await Promise.all([
    supabase
      .from("space_reviews")
      .select("id, content_hash, lang, model, created_at, result")
      .eq("space_id", spaceId)
      .eq("user_id", userId)
      .eq("kind", "space")
      .eq("status", "done")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .overrideTypes<SpaceReview | null, { merge: false }>(),
    supabase.rpc("space_reviews_left"),
    // "Fix this agreement" corrections of this space.
    supabase
      .from("space_reviews")
      .select("id, content_hash, result")
      .eq("space_id", spaceId)
      .eq("user_id", userId)
      .eq("kind", "agreement")
      .eq("status", "done")
      .order("created_at", { ascending: false })
      .limit(50)
      .overrideTypes<AgreementFix[], { merge: false }>(),
  ]);
  if (error) throw new Error(error.message);
  if (leftError) throw new Error(leftError.message);
  if (fixesError) throw new Error(fixesError.message);
  return { review: data, left: typeof left === "number" ? left : 0, agreementFixes: fixes ?? [] };
}

/** The signed-in person's latest AI comparison of values, and how many AI requests they have left today. */
export async function getMyValuesReview(
  lang: Locale,
  spaceId: string,
): Promise<{ review: ValuesReview | null; left: number }> {
  if (!z.uuid().safeParse(spaceId).success) notFound();
  const { supabase, userId } = await requireUser(lang);
  const [{ data, error }, { data: left, error: leftError }] = await Promise.all([
    supabase
      .from("space_reviews")
      .select("id, content_hash, created_at, result")
      .eq("space_id", spaceId)
      .eq("user_id", userId)
      .eq("kind", "values")
      .eq("status", "done")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .overrideTypes<ValuesReview | null, { merge: false }>(),
    supabase.rpc("space_reviews_left"),
  ]);
  if (error) throw new Error(error.message);
  if (leftError) throw new Error(leftError.message);
  return { review: data, left: typeof left === "number" ? left : 0 };
}

/**
 * The signed-in person's latest "prepare the conversation" questions per
 * agreement of a space (newest first wins), and how many AI requests they
 * have left today.
 */
export async function getMyConversationPreps(
  lang: Locale,
  spaceId: string,
): Promise<{ preps: Map<string, ConversationPrep>; left: number }> {
  if (!z.uuid().safeParse(spaceId).success) notFound();
  const { supabase, userId } = await requireUser(lang);
  const [{ data, error }, { data: left, error: leftError }] = await Promise.all([
    supabase
      .from("space_reviews")
      .select("content_hash, created_at, result")
      .eq("space_id", spaceId)
      .eq("user_id", userId)
      .eq("kind", "conversation")
      .eq("status", "done")
      .order("created_at", { ascending: false })
      .limit(100)
      .overrideTypes<ConversationPrep[], { merge: false }>(),
    supabase.rpc("space_reviews_left"),
  ]);
  if (error) throw new Error(error.message);
  if (leftError) throw new Error(leftError.message);
  const preps = new Map<string, ConversationPrep>();
  for (const row of data ?? []) {
    const id = row.result?.agreementId;
    if (id && !preps.has(id)) preps.set(id, row);
  }
  return { preps, left: typeof left === "number" ? left : 0 };
}

const NOTIFICATIONS_LIMIT = 20;

type NotificationRow = {
  id: string;
  type: NotificationType;
  space_id: string;
  agreement_id: string | null;
  count: number;
  read_at: string | null;
  created_at: string;
  actor: ProfileSummary | null;
  detail: string | null;
  spaces: { name: string } | null;
  agreements: { title: string; category: AgreementCategory } | null;
};

/**
 * Latest notifications of the signed-in person plus the unread count. RLS
 * returns only their own; a space or agreement they can no longer see
 * comes back as null and the notification is skipped.
 */
export async function getNotifications(lang: Locale): Promise<NotificationFeed> {
  const { supabase } = await requireUser(lang);
  const [{ data }, { count }, invitations] = await Promise.all([
    supabase
      .from("notifications")
      .select(
        `id, type, space_id, agreement_id, count, read_at, created_at, detail,
         actor:profiles!notifications_actor_id_fkey ( first_name, last_name, email ),
         spaces ( name ),
         agreements ( title, category )`,
      )
      .order("created_at", { ascending: false })
      .limit(NOTIFICATIONS_LIMIT)
      .overrideTypes<NotificationRow[], { merge: false }>(),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
    getMyInvitations(lang),
  ]);

  const items: AppNotification[] = (data ?? [])
    .filter((row) => row.spaces && (row.agreement_id === null || row.agreements))
    .map((row) => ({
      id: row.id,
      type: row.type,
      spaceId: row.space_id,
      spaceName: row.spaces!.name,
      agreementId: row.agreement_id,
      agreementTitle: row.agreements?.title ?? null,
      agreementCategory: row.agreements?.category ?? null,
      actorName: row.actor ? displayName(row.actor) : null,
      detail: row.detail,
      count: row.count,
      read: row.read_at !== null,
      createdAt: row.created_at,
    }));

  return { unread: count ?? 0, items, invitations: invitations.length };
}

// ---------------------------------------------------------------------------
// Pending for you
// ---------------------------------------------------------------------------

/** Agreement fields needed to tell whether it waits for the person's "I agree". */
const PENDING_AGREEMENT = `id, title, category, space_id, author_id, updated_at,
  spaces ( name, categories ),
  agreement_participants ( user_id ),
  agreement_confirmations ( user_id ),
  negotiation_requests ( status )`;

type PendingAgreementRow = {
  id: string;
  title: string;
  category: string;
  space_id: string;
  author_id: string;
  updated_at: string;
  spaces: { name: string; categories: string[] } | null;
  agreement_participants: { user_id: string }[];
  agreement_confirmations: { user_id: string }[];
  negotiation_requests: { status: string }[];
};

/** Whether an agreement's category is in use in its space (hidden ones wait for nothing). */
function inUse(category: string, space: { categories: string[] } | null): boolean {
  return space !== null && spaceCategories(space.categories).includes(category as AgreementCategory);
}

/**
 * What waits for the signed-in person across all their spaces: agreements to
 * confirm (same rule as the status: two or more people, no open proposal),
 * proposals to vote on (the proposer votes when proposing) and unread notes.
 * RLS limits every list to what the person can see.
 */
export const getPendingForMe = cache(async (lang: Locale): Promise<PendingForMe> => {
  const { supabase, userId } = await requireUser(lang);
  const [authored, involved, proposals, notes, toReview, openRounds] = await Promise.all([
    supabase.from("agreements").select(PENDING_AGREEMENT).eq("author_id", userId).neq("category", "base"),
    supabase.from("agreement_participants").select(`agreements ( ${PENDING_AGREEMENT} )`).eq("user_id", userId),
    supabase
      .from("negotiation_requests")
      .select(
        "created_at, negotiation_votes ( user_id ), agreements ( id, title, category, space_id, spaces ( name, categories ) )",
      )
      .eq("status", "open"),
    supabase
      .from("notifications")
      .select("id, count, created_at, agreements ( id, title, category, space_id ), spaces ( name, categories )")
      .eq("type", "note_added")
      .is("read_at", null)
      .order("created_at", { ascending: false }),
    // Reviews the person closes alone (principles, single-person agreements).
    supabase
      .from("agreements")
      .select(
        "id, title, category, space_id, author_id, review_on, spaces ( name, categories ), agreement_participants ( user_id )",
      )
      .eq("author_id", userId)
      .eq("review_pending", true),
    // Open rounds of the person's spaces (RLS: members only).
    supabase.from("space_rounds").select("id, space_id, started_at, spaces ( name, categories )").is("closed_at", null),
  ]);

  const rows = new Map<string, PendingAgreementRow>();
  for (const row of (authored.data ?? []) as PendingAgreementRow[]) {
    if (inUse(row.category, row.spaces)) rows.set(row.id, row);
  }
  for (const link of (involved.data ?? []) as { agreements: PendingAgreementRow | null }[]) {
    if (link.agreements && inUse(link.agreements.category, link.agreements.spaces)) {
      rows.set(link.agreements.id, link.agreements);
    }
  }

  const confirm: PendingItem[] = [];
  for (const row of rows.values()) {
    if (row.category === "base" || !row.spaces) continue;
    const parties = new Set([row.author_id, ...row.agreement_participants.map((p) => p.user_id)]);
    if (parties.size < 2 || row.negotiation_requests.some((r) => r.status === "open")) continue;
    if (row.agreement_confirmations.some((c) => c.user_id === userId)) continue;
    confirm.push({
      agreementId: row.id,
      title: row.title,
      category: row.category as AgreementCategory,
      spaceId: row.space_id,
      spaceName: row.spaces.name,
      at: row.updated_at,
    });
  }

  const vote: PendingItem[] = [];
  for (const request of proposals.data ?? []) {
    const agreement = request.agreements;
    if (!agreement?.spaces || request.negotiation_votes.some((v) => v.user_id === userId)) continue;
    if (!inUse(agreement.category, agreement.spaces)) continue;
    vote.push({
      agreementId: agreement.id,
      title: agreement.title,
      category: agreement.category as AgreementCategory,
      spaceId: agreement.space_id,
      spaceName: agreement.spaces.name,
      at: request.created_at,
    });
  }

  const pendingNotes: PendingNotes[] = [];
  for (const notice of notes.data ?? []) {
    if (!notice.agreements || !notice.spaces || !inUse(notice.agreements.category, notice.spaces)) continue;
    pendingNotes.push({
      agreementId: notice.agreements.id,
      title: notice.agreements.title,
      category: notice.agreements.category as AgreementCategory,
      spaceId: notice.agreements.space_id,
      spaceName: notice.spaces.name,
      at: notice.created_at,
      notificationId: notice.id,
      count: notice.count,
    });
  }

  const review: PendingItem[] = [];
  for (const row of toReview.data ?? []) {
    if (!row.spaces || !row.review_on || !inUse(row.category, row.spaces)) continue;
    const participants = row.agreement_participants.map((p) => ({ user_id: p.user_id, profile: null }));
    if (!reviewedByAuthor({ category: row.category as AgreementCategory, author_id: row.author_id, participants })) continue;
    review.push({
      agreementId: row.id,
      title: row.title,
      category: row.category as AgreementCategory,
      spaceId: row.space_id,
      spaceName: row.spaces.name,
      at: row.review_on,
    });
  }

  // Rounds: the person answers principles and the agreements they are in.
  const rounds: PendingRound[] = [];
  const open = openRounds.data ?? [];
  if (open.length > 0) {
    const [bases, mine] = await Promise.all([
      supabase
        .from("agreements")
        .select("id, space_id")
        .eq("category", "base")
        .in(
          "space_id",
          open.map((r) => r.space_id),
        ),
      supabase
        .from("round_answers")
        .select("round_id, agreement_id")
        .eq("user_id", userId)
        .in(
          "round_id",
          open.map((r) => r.id),
        ),
    ]);
    for (const round of open) {
      if (!round.spaces) continue;
      const ids = new Set([...rows.values()].filter((a) => a.space_id === round.space_id).map((a) => a.id));
      if (inUse("base", round.spaces)) {
        for (const base of bases.data ?? []) if (base.space_id === round.space_id) ids.add(base.id);
      }
      const answered = new Set((mine.data ?? []).filter((x) => x.round_id === round.id).map((x) => x.agreement_id));
      const left = [...ids].filter((id) => !answered.has(id)).length;
      if (left > 0) rounds.push({ spaceId: round.space_id, spaceName: round.spaces.name, left, at: round.started_at });
    }
  }

  const newest = (a: PendingItem, b: PendingItem) => b.at.localeCompare(a.at);
  return {
    confirm: confirm.sort(newest),
    vote: vote.sort(newest),
    notes: pendingNotes,
    review: review.sort(newest),
    rounds,
  };
});

/**
 * Rounds of a space: the open one (if any) and the latest closed ones, with
 * the answers the viewer may see (RLS hides answers on hidden agreements).
 */
export const getSpaceRounds = cache(
  async (lang: Locale, spaceId: string): Promise<{ open: SpaceRound | null; closed: SpaceRound[] }> => {
    if (!z.uuid().safeParse(spaceId).success) notFound();
    const { supabase } = await requireUser(lang);
    const { data: rounds, error } = await supabase
      .from("space_rounds")
      .select("id, started_by, started_at, closed_at, closed_by, close_reason")
      .eq("space_id", spaceId)
      .order("started_at", { ascending: false })
      .limit(6);
    if (error) throw new Error(error.message);
    const list = rounds ?? [];
    const { data: answers, error: answersError } = list.length
      ? await supabase
          .from("round_answers")
          .select("round_id, agreement_id, user_id, answer, comment, answered_at")
          .in(
            "round_id",
            list.map((r) => r.id),
          )
      : { data: [], error: null };
    if (answersError) throw new Error(answersError.message);

    const toRound = (row: (typeof list)[number]): SpaceRound => ({
      id: row.id,
      startedBy: row.started_by,
      startedAt: row.started_at,
      closedAt: row.closed_at,
      closedBy: row.closed_by,
      closeReason: row.close_reason === "manual" || row.close_reason === "complete" ? row.close_reason : null,
      answers: (answers ?? [])
        .filter((a) => a.round_id === row.id && (ROUND_ANSWERS as readonly string[]).includes(a.answer))
        .map((a) => ({
          agreementId: a.agreement_id,
          userId: a.user_id,
          answer: a.answer as RoundAnswerValue,
          comment: a.comment,
          answeredAt: a.answered_at,
        })),
    });
    const openRow = list.find((r) => r.closed_at === null);
    return {
      open: openRow ? toRound(openRow) : null,
      closed: list.filter((r) => r.closed_at !== null).slice(0, 5).map(toRound),
    };
  },
);

// ---------------------------------------------------------------------------
// Invitations
// ---------------------------------------------------------------------------

type IncomingInvitationRow = {
  id: string;
  space_id: string;
  space_name: string;
  space_kind: SpaceKind;
  inviter_name: string | null;
  created_at: string;
  expires_at: string;
};

/** Email invitations addressed to the signed-in person (confirmed email only, set in SQL). */
/**
 * Tutorials the signed-in person has seen. On an error (for example before the
 * migration runs) they count as turned off, so they never start on every visit.
 */
export const getTourState = cache(async (lang: Locale): Promise<TourState> => {
  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.from("user_tours").select("seen, off").maybeSingle();
  if (error) return { seen: [], off: true };
  const row = data as { seen: unknown; off: unknown } | null;
  return {
    seen: Array.isArray(row?.seen) ? row.seen.filter((s): s is string => typeof s === "string") : [],
    off: row?.off === true,
  };
});

export const getMyInvitations = cache(async (lang: Locale): Promise<IncomingInvitation[]> => {
  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.rpc("my_space_invitations");
  if (error || !Array.isArray(data)) return [];
  return (data as IncomingInvitationRow[]).map((row) => ({
    id: row.id,
    spaceId: row.space_id,
    spaceName: row.space_name,
    spaceKind: row.space_kind,
    inviterName: row.inviter_name,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  }));
});

/**
 * Pending, unexpired invitations of a space. RLS returns the caller's own
 * and, for the space owner, all of them. The token hash is not readable.
 */
export async function getSpaceInvitations(lang: Locale, spaceId: string): Promise<SpaceInvitation[]> {
  const { supabase } = await requireUser(lang);
  const { data } = await supabase
    .from("space_invitations")
    .select("id, kind, invitee_email, invited_by, created_at, expires_at")
    .eq("space_id", spaceId)
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .overrideTypes<
      {
        id: string;
        kind: "email" | "link";
        invitee_email: string | null;
        invited_by: string;
        created_at: string;
        expires_at: string;
      }[],
      { merge: false }
    >();
  return (data ?? []).map((row) => ({
    id: row.id,
    kind: row.kind,
    email: row.invitee_email,
    invitedBy: row.invited_by,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  }));
}

/** What an invitation link leads to, for the signed-in person. */
export async function getInviteLink(lang: Locale, token: string): Promise<InviteLinkInfo> {
  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.rpc("get_space_invite_link", { p_token: token });
  if (error || !data) return { status: "not_found" };
  const row = data as {
    status: InviteLinkInfo["status"];
    space_id?: string;
    space_name?: string;
    space_kind?: SpaceKind;
    inviter_name?: string | null;
    expires_at?: string;
  };
  if (row.status === "valid") {
    return {
      status: "valid",
      spaceName: row.space_name ?? "",
      spaceKind: row.space_kind ?? "other",
      inviterName: row.inviter_name ?? null,
      expiresAt: row.expires_at ?? "",
    };
  }
  if (row.status === "already_member" && row.space_id) return { status: "already_member", spaceId: row.space_id };
  if (["expired", "used", "cancelled", "not_authenticated"].includes(row.status)) {
    return { status: row.status as "expired" | "used" | "cancelled" | "not_authenticated" };
  }
  return { status: "not_found" };
}

const HISTORY_LIMIT = 200;

/**
 * The history of one agreement, newest first (RLS: only if the person can
 * see the agreement). Names of people who left the space may be missing.
 */
export async function getAgreementHistory(lang: Locale, agreementId: string): Promise<AgreementHistoryEvent[]> {
  if (!z.uuid().safeParse(agreementId).success) return [];
  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("agreement_history")
    .select(
      `id, kind, created_at, actor_id, title, description, needs, category, old_title, old_description, old_needs, old_category,
       visibility, subject_id, label, value_key, related_agreement_id, restored_from, review_on, trial,
       actor:profiles!agreement_history_actor_id_fkey ( first_name, last_name, email ),
       subject:profiles!agreement_history_subject_id_fkey ( first_name, last_name, email )`,
    )
    .eq("agreement_id", agreementId)
    .order("seq", { ascending: false })
    .limit(HISTORY_LIMIT);
  if (error) throw new Error(error.message);

  return (data ?? []).map(
    (h): AgreementHistoryEvent => ({
      id: h.id,
      kind: h.kind as AgreementHistoryEvent["kind"],
      createdAt: h.created_at,
      actorId: h.actor_id,
      actor: one<ProfileSummary>(h.actor),
      title: h.title,
      description: h.description,
      needs: h.needs,
      category: h.category as AgreementHistoryEvent["category"],
      oldTitle: h.old_title,
      oldDescription: h.old_description,
      oldNeeds: h.old_needs,
      oldCategory: h.old_category as AgreementHistoryEvent["oldCategory"],
      visibility: h.visibility as AgreementHistoryEvent["visibility"],
      subjectId: h.subject_id,
      subject: one<ProfileSummary>(h.subject),
      label: h.label,
      valueKey: h.value_key,
      relatedAgreementId: h.related_agreement_id,
      restoredFrom: h.restored_from,
      reviewOn: h.review_on,
      trial: h.trial,
    }),
  );
}
