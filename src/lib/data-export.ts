import "server-only";
import type { Locale } from "@/i18n/config";
import type { Json } from "@/lib/supabase/database.types";
import type { createClient } from "@/lib/supabase/server";
import { agreementStatus, type AgreementCategory, type NegotiationStatus } from "@/lib/types";

type Client = Awaited<ReturnType<typeof createClient>>;

/** Bump when the shape of the file changes. */
export const DATA_EXPORT_VERSION = 1;

const PAGE = 1000;

/** Every row of a query, page by page (the API returns at most 1000 at a time). */
async function all<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error("data export query failed");
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return rows;
  }
}

type SpaceRow = {
  space_id: string;
  role: string;
  created_at: string;
  spaces: {
    name: string;
    kind: string;
    owner_id: string;
    description: string | null;
    relationship_types: string[] | null;
    custom_relationship_types: string[] | null;
    created_at: string;
  } | null;
};

type AuthoredRow = {
  id: string;
  space_id: string;
  author_id: string;
  category: AgreementCategory;
  title: string;
  description: string | null;
  needs: string | null;
  visibility: string;
  is_trial: boolean;
  review_on: string | null;
  review_pending: boolean;
  created_at: string;
  updated_at: string;
  agreement_participants: { user_id: string }[];
  agreement_confirmations: { user_id: string }[];
  negotiation_requests: { status: NegotiationStatus; created_at: string }[];
  agreement_value_tags: { catalog_key: string | null; custom_tag_id: string | null }[];
  agreement_safe_words: { safe_word_id: string }[];
};

type LookupRow = { id: string; title: string; category: AgreementCategory; space_id: string };
type ValueTagRow = { id: string; label: string; space_id: string; created_by: string; created_at: string };
type SafeWordRow = {
  id: string;
  space_id: string;
  word: string;
  detail: string;
  created_by: string;
  created_at: string;
  updated_at: string;
};

/**
 * Everything the signed-in person wrote or answered, as one JSON-ready
 * object. Every read goes through their session, so RLS limits it to what
 * they can still see; only their own rows are kept. Other people's names,
 * emails and ids are left out: agreements of other people appear only by
 * title, as context for the person's own notes, confirmations and answers.
 */
export async function buildDataExport(supabase: Client, userId: string, lang: Locale) {
  const [
    claims,
    profile,
    tours,
    memberships,
    authored,
    lookup,
    valueTags,
    safeWords,
    notes,
    confirmations,
    stances,
    proposals,
    votes,
    roundAnswers,
    roundsStarted,
    reminders,
    externalPeople,
    externalBonds,
    memberBonds,
    links,
    aiResults,
    history,
    invitations,
  ] = await Promise.all([
    supabase.auth.getClaims(),
    supabase
      .from("profiles")
      .select(
        "first_name, last_name, email, avatar, photo_path, preferred_language, consent_version, consented_at, created_at, updated_at",
      )
      .eq("id", userId)
      .maybeSingle(),
    supabase.from("user_tours").select("seen, off").eq("user_id", userId).maybeSingle(),
    all<SpaceRow>((from, to) =>
      supabase
        .from("space_members")
        .select(
          "space_id, role, created_at, spaces ( name, kind, owner_id, description, relationship_types, custom_relationship_types, created_at )",
        )
        .eq("user_id", userId)
        .order("space_id")
        .range(from, to),
    ),
    all<AuthoredRow>((from, to) =>
      supabase
        .from("agreements")
        .select(
          `id, space_id, author_id, category, title, description, needs, visibility, is_trial, review_on,
           review_pending, created_at, updated_at,
           agreement_participants ( user_id ),
           agreement_confirmations ( user_id ),
           negotiation_requests ( status, created_at ),
           agreement_value_tags ( catalog_key, custom_tag_id ),
           agreement_safe_words ( safe_word_id )`,
        )
        .eq("author_id", userId)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    // Titles only, to name the agreements the person's answers refer to.
    all<LookupRow>((from, to) =>
      supabase.from("agreements").select("id, title, category, space_id").order("id").range(from, to),
    ),
    all<ValueTagRow>((from, to) =>
      supabase
        .from("space_value_tags")
        .select("id, label, space_id, created_by, created_at")
        .order("id")
        .range(from, to),
    ),
    all<SafeWordRow>((from, to) =>
      supabase
        .from("safe_words")
        .select("id, space_id, word, detail, created_by, created_at, updated_at")
        .order("id")
        .range(from, to),
    ),
    all<{
      agreement_id: string;
      body: string;
      is_private: boolean;
      created_at: string;
      updated_at: string;
    }>((from, to) =>
      supabase
        .from("agreement_notes")
        .select("agreement_id, body, is_private, created_at, updated_at")
        .eq("author_id", userId)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    all<{ agreement_id: string; created_at: string }>((from, to) =>
      supabase
        .from("agreement_confirmations")
        .select("agreement_id, created_at")
        .eq("user_id", userId)
        .order("agreement_id")
        .range(from, to),
    ),
    all<{ agreement_id: string; stance: string; comment: string | null; updated_at: string }>((from, to) =>
      supabase
        .from("principle_stances")
        .select("agreement_id, stance, comment, updated_at")
        .eq("user_id", userId)
        .order("agreement_id")
        .range(from, to),
    ),
    all<{
      agreement_id: string;
      proposed_title: string;
      proposed_description: string | null;
      proposed_needs: string | null;
      reason: string | null;
      status: string;
      created_at: string;
      resolved_at: string | null;
    }>((from, to) =>
      supabase
        .from("negotiation_requests")
        .select("agreement_id, proposed_title, proposed_description, proposed_needs, reason, status, created_at, resolved_at")
        .eq("proposer_id", userId)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    all<{
      decision: string;
      comment: string | null;
      created_at: string;
      negotiation_requests: { agreement_id: string } | null;
    }>((from, to) =>
      supabase
        .from("negotiation_votes")
        .select("decision, comment, created_at, negotiation_requests ( agreement_id )")
        .eq("user_id", userId)
        .order("request_id")
        .range(from, to),
    ),
    all<{ round_id: string; agreement_id: string; answer: string; comment: string | null; answered_at: string }>(
      (from, to) =>
        supabase
          .from("round_answers")
          .select("round_id, agreement_id, answer, comment, answered_at")
          .eq("user_id", userId)
          .order("round_id")
          .order("agreement_id")
          .range(from, to),
    ),
    all<{ id: string; space_id: string; started_at: string; closed_at: string | null; close_reason: string | null }>(
      (from, to) =>
        supabase
          .from("space_rounds")
          .select("id, space_id, started_at, closed_at, close_reason")
          .eq("started_by", userId)
          .order("started_at")
          .order("id")
          .range(from, to),
    ),
    all<{
      space_id: string;
      title: string | null;
      frequency_days: number;
      next_run_on: string | null;
      last_sent_at: string | null;
      created_at: string;
    }>((from, to) =>
      supabase
        .from("space_reminders")
        .select("space_id, title, frequency_days, next_run_on, last_sent_at, created_at")
        .eq("user_id", userId)
        .order("space_id")
        .range(from, to),
    ),
    all<{ id: string; space_id: string; name: string; note: string | null; created_at: string; updated_at: string }>(
      (from, to) =>
        supabase
          .from("external_people")
          .select("id, space_id, name, note, created_at, updated_at")
          .eq("created_by", userId)
          .order("created_at")
          .order("id")
          .range(from, to),
    ),
    all<{ external_id: string; space_id: string; types: string[]; created_at: string; updated_at: string }>(
      (from, to) =>
        supabase
          .from("external_bonds")
          .select("external_id, space_id, types, created_at, updated_at")
          .eq("user_id", userId)
          .order("external_id")
          .range(from, to),
    ),
    all<{
      space_id: string;
      user_a: string;
      user_b: string;
      types: string[];
      label: string | null;
      name_by_a: string | null;
      name_by_b: string | null;
      updated_at: string;
    }>((from, to) =>
      supabase
        .from("member_bonds")
        .select("space_id, user_a, user_b, types, label, name_by_a, name_by_b, updated_at")
        .or(`user_a.eq.${userId},user_b.eq.${userId}`)
        .order("space_id")
        .order("user_a")
        .order("user_b")
        .range(from, to),
    ),
    all<{ kind: string; from_id: string; to_id: string; created_at: string }>((from, to) =>
      supabase
        .from("agreement_links")
        .select("kind, from_id, to_id, created_at")
        .eq("created_by", userId)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    all<{
      space_id: string;
      kind: string;
      status: string;
      lang: string;
      model: string | null;
      result: Json | null;
      created_at: string;
      finished_at: string | null;
    }>((from, to) =>
      supabase
        .from("space_reviews")
        .select("space_id, kind, status, lang, model, result, created_at, finished_at")
        .eq("user_id", userId)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    all<{
      agreement_id: string;
      kind: string;
      created_at: string;
      title: string | null;
      old_title: string | null;
      description: string | null;
      old_description: string | null;
      needs: string | null;
      old_needs: string | null;
      category: string | null;
      old_category: string | null;
      visibility: string | null;
      review_on: string | null;
      trial: boolean | null;
      label: string | null;
      value_key: string | null;
      link_kind: string | null;
      related_agreement_id: string | null;
      safe_word_id: string | null;
    }>((from, to) =>
      supabase
        .from("agreement_history")
        .select(
          `agreement_id, kind, created_at, title, old_title, description, old_description, needs, old_needs,
           category, old_category, visibility, review_on, trial, label, value_key, link_kind,
           related_agreement_id, safe_word_id`,
        )
        .eq("actor_id", userId)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    // Without the invited email: it belongs to someone else.
    all<{
      space_id: string;
      kind: string;
      status: string;
      created_at: string;
      expires_at: string;
      responded_at: string | null;
    }>((from, to) =>
      supabase
        .from("space_invitations")
        .select("space_id, kind, status, created_at, expires_at, responded_at")
        .eq("invited_by", userId)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
  ]);

  if (profile.error || tours.error) throw new Error("data export query failed");

  const spaceNames = new Map(memberships.map((m) => [m.space_id, m.spaces?.name ?? null]));
  const space = (id: string) => ({ id, name: spaceNames.get(id) ?? null });
  const agreementsById = new Map(lookup.map((a) => [a.id, a]));
  const agreement = (id: string) => {
    const found = agreementsById.get(id);
    return { id, title: found?.title ?? null, category: found?.category ?? null };
  };
  const valueLabels = new Map(valueTags.map((t) => [t.id, t.label]));
  const words = new Map(safeWords.map((w) => [w.id, w.word]));

  const appMetadata = claims.data?.claims?.app_metadata as { providers?: unknown } | undefined;
  const providers = Array.isArray(appMetadata?.providers)
    ? appMetadata.providers.filter((p): p is string => typeof p === "string")
    : [];

  return {
    format: "polyagreement-data-export",
    version: DATA_EXPORT_VERSION,
    exported_at: new Date().toISOString(),
    language: lang,
    profile: profile.data ?? null,
    sign_in_methods: providers,
    tutorials: tours.data ? { seen: tours.data.seen, off: tours.data.off } : null,
    spaces: memberships.map((m) => {
      const owned = m.spaces?.owner_id === userId;
      return {
        id: m.space_id,
        name: m.spaces?.name ?? null,
        kind: m.spaces?.kind ?? null,
        role: m.role,
        joined_at: m.created_at,
        created_by_you: owned,
        // What the owner wrote about the space.
        ...(owned && m.spaces
          ? {
              description: m.spaces.description,
              relationship_types: m.spaces.relationship_types,
              custom_relationship_types: m.spaces.custom_relationship_types,
              created_at: m.spaces.created_at,
            }
          : {}),
      };
    }),
    agreements: authored.map((a) => {
      const latest = [...a.negotiation_requests].sort((x, y) => y.created_at.localeCompare(x.created_at))[0];
      return {
        id: a.id,
        space: space(a.space_id),
        category: a.category,
        title: a.title,
        description: a.description,
        what_i_need_and_how: a.needs,
        visibility: a.visibility,
        trial: a.is_trial,
        review_on: a.review_on,
        review_pending: a.review_pending,
        status: agreementStatus({
          category: a.category,
          author_id: a.author_id,
          participants: a.agreement_participants,
          confirmedBy: a.agreement_confirmations.map((c) => c.user_id),
          negotiation: latest ?? null,
        }),
        people_involved: a.agreement_participants.filter((p) => p.user_id !== userId).length,
        values: a.agreement_value_tags.map((t) =>
          t.catalog_key ?? (t.custom_tag_id ? (valueLabels.get(t.custom_tag_id) ?? null) : null),
        ),
        safe_words: a.agreement_safe_words.map((w) => words.get(w.safe_word_id) ?? null),
        created_at: a.created_at,
        updated_at: a.updated_at,
      };
    }),
    notes: notes.map((n) => ({
      agreement: agreement(n.agreement_id),
      body: n.body,
      private: n.is_private,
      created_at: n.created_at,
      updated_at: n.updated_at,
    })),
    confirmations: confirmations.map((c) => ({ agreement: agreement(c.agreement_id), confirmed_at: c.created_at })),
    principle_stances: stances.map((s) => ({
      agreement: agreement(s.agreement_id),
      stance: s.stance,
      comment: s.comment,
      updated_at: s.updated_at,
    })),
    change_proposals: proposals.map((p) => ({
      agreement: agreement(p.agreement_id),
      proposed_title: p.proposed_title,
      proposed_description: p.proposed_description,
      proposed_what_i_need_and_how: p.proposed_needs,
      reason: p.reason,
      status: p.status,
      created_at: p.created_at,
      resolved_at: p.resolved_at,
    })),
    votes: votes.map((v) => ({
      agreement: v.negotiation_requests ? agreement(v.negotiation_requests.agreement_id) : null,
      decision: v.decision,
      comment: v.comment,
      created_at: v.created_at,
    })),
    check_in_answers: roundAnswers.map((r) => ({
      check_in_id: r.round_id,
      agreement: agreement(r.agreement_id),
      answer: r.answer,
      comment: r.comment,
      answered_at: r.answered_at,
    })),
    check_ins_started: roundsStarted.map((r) => ({
      id: r.id,
      space: space(r.space_id),
      started_at: r.started_at,
      closed_at: r.closed_at,
      close_reason: r.close_reason,
    })),
    safe_words: safeWords
      .filter((w) => w.created_by === userId)
      .map((w) => ({
        space: space(w.space_id),
        word: w.word,
        detail: w.detail,
        created_at: w.created_at,
        updated_at: w.updated_at,
      })),
    custom_values: valueTags
      .filter((t) => t.created_by === userId)
      .map((t) => ({ space: space(t.space_id), label: t.label, created_at: t.created_at })),
    reminders: reminders.map((r) => ({
      space: space(r.space_id),
      title: r.title,
      frequency_days: r.frequency_days,
      next_run_on: r.next_run_on,
      last_sent_at: r.last_sent_at,
      created_at: r.created_at,
    })),
    external_people: externalPeople.map((p) => ({
      id: p.id,
      space: space(p.space_id),
      name: p.name,
      note: p.note,
      created_at: p.created_at,
      updated_at: p.updated_at,
    })),
    // Bonds keep only what the person set: no ids or names of the other member.
    bonds_with_members: memberBonds.map((b) => ({
      space: space(b.space_id),
      types: b.types,
      label: b.label,
      your_name_for_them: b.user_a === userId ? b.name_by_a : b.name_by_b,
      updated_at: b.updated_at,
    })),
    bonds_with_external_people: externalBonds.map((b) => ({
      space: space(b.space_id),
      external_person_id: b.external_id,
      types: b.types,
      created_at: b.created_at,
      updated_at: b.updated_at,
    })),
    agreement_links: links.map((l) => ({
      kind: l.kind,
      from: agreement(l.from_id),
      to: agreement(l.to_id),
      created_at: l.created_at,
    })),
    ai_results: aiResults.map((r) => ({
      space: space(r.space_id),
      kind: r.kind,
      status: r.status,
      language: r.lang,
      model: r.model,
      result: r.result,
      created_at: r.created_at,
      finished_at: r.finished_at,
    })),
    history: history.map((h) => ({
      agreement: agreement(h.agreement_id),
      kind: h.kind,
      created_at: h.created_at,
      title: h.title,
      old_title: h.old_title,
      description: h.description,
      old_description: h.old_description,
      what_i_need_and_how: h.needs,
      old_what_i_need_and_how: h.old_needs,
      category: h.category,
      old_category: h.old_category,
      visibility: h.visibility,
      review_on: h.review_on,
      trial: h.trial,
      // Value names only; external people's names stay out.
      value: h.value_key ?? (h.kind.startsWith("value_") ? h.label : null),
      link_kind: h.link_kind,
      related_agreement: h.related_agreement_id ? agreement(h.related_agreement_id) : null,
      safe_word: h.safe_word_id ? (words.get(h.safe_word_id) ?? null) : null,
    })),
    invitations_sent: invitations.map((i) => ({
      space: space(i.space_id),
      kind: i.kind,
      status: i.status,
      created_at: i.created_at,
      expires_at: i.expires_at,
      responded_at: i.responded_at,
    })),
  };
}
