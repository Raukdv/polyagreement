import "server-only";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { diffWords } from "@/lib/diff";
import { linksOf, otherEnd, relationFrom } from "@/lib/links";
import { parseNoteBody } from "@/lib/note-body";
import {
  LINK_RELATIONS,
  agreementParties,
  agreementStatus,
  displayName,
  takesParticipants,
  type Agreement,
  type AgreementCategory,
  type AgreementStatus,
  type NegotiationLogEntry,
  type NoteColor,
  type SpaceDetail,
  type SpaceNote,
  type SpaceValueTag,
  type Stance,
} from "@/lib/types";

/*
 * PDF export of a space. react-pdf does not understand OKLCH, so the
 * rainbow palette is repeated here in hex (converted from globals.css).
 * Built-in Helvetica covers Spanish accents (WinAnsi), so no font files.
 */

const RB = {
  red: { 50: "#fff5f4", 100: "#ffe5e3", 300: "#ffb7b6", 700: "#96353b", 800: "#6e282b" },
  orange: { 50: "#fff6f0", 100: "#ffe8d6", 300: "#ffbf93", 700: "#904100", 800: "#693000" },
  yellow: { 50: "#fcf8ee", 100: "#f9eed1", 300: "#e7cd86", 700: "#775500", 800: "#573e00" },
  green: { 50: "#f2fbf4", 100: "#dcf7e1", 300: "#a2e1af", 700: "#006e30", 800: "#085023" },
  teal: { 50: "#eefcfb", 100: "#d1f7f7", 300: "#7ee3e3", 700: "#006f71", 800: "#005153" },
  blue: { 50: "#f2f9ff", 100: "#dbf1ff", 300: "#a0d5ff", 700: "#065da0", 800: "#0a4475" },
  violet: { 50: "#faf7ff", 100: "#f2e9ff", 300: "#d9c2ff", 700: "#674698", 800: "#4b346f" },
} as const;

type Hue = keyof typeof RB;

const RAINBOW_ORDER: Hue[] = ["red", "orange", "yellow", "green", "teal", "blue", "violet"];

const CATEGORY_HUE: Record<AgreementCategory, Hue> = {
  base: "blue",
  negotiable: "yellow",
  non_negotiable: "red",
  boundary: "violet",
};

/** Same tones as the status badge and the stance chips in the app. */
const STATUS_HUE: Record<AgreementStatus, Hue> = { proposed: "yellow", accepted: "green", review: "blue" };
const STANCE_HUE: Record<Stance, Hue> = { share: "green", nuance: "yellow", disagree: "red" };
const STATUSES: AgreementStatus[] = ["accepted", "proposed", "review"];

const INK = "#2b2635";
const MUTED = "#6f6880";
const LINE = "#ebe6f2";

const s = StyleSheet.create({
  page: {
    paddingTop: 44,
    paddingBottom: 56,
    paddingHorizontal: 44,
    fontFamily: "Helvetica",
    fontSize: 10,
    lineHeight: 1.45,
    color: INK,
  },
  rainbow: { flexDirection: "row", height: 4, marginBottom: 22, borderRadius: 2 },
  brand: { fontSize: 8, letterSpacing: 1.2, color: MUTED, textTransform: "uppercase", marginBottom: 6 },
  title: { fontFamily: "Helvetica-Bold", fontSize: 24, lineHeight: 1.2, marginBottom: 6 },
  subtitle: { fontSize: 10, color: MUTED, marginBottom: 2 },
  description: { fontSize: 11, marginTop: 10 },
  box: { borderWidth: 1, borderColor: LINE, borderRadius: 8, padding: 12, marginTop: 18 },
  boxTitle: { fontFamily: "Helvetica-Bold", fontSize: 10, marginBottom: 6 },
  row: { flexDirection: "row", flexWrap: "wrap" },
  pill: { borderRadius: 8, paddingVertical: 2, paddingHorizontal: 7, marginRight: 5, marginBottom: 5, fontSize: 9 },
  bondLine: { fontSize: 8.5, color: MUTED, marginTop: 2 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  sectionHeader: { flexDirection: "row", alignItems: "center", marginTop: 24, marginBottom: 4 },
  sectionChip: { width: 10, height: 10, borderRadius: 3, marginRight: 8 },
  sectionTitle: { fontFamily: "Helvetica-Bold", fontSize: 15 },
  sectionHint: { fontSize: 9, color: MUTED, marginBottom: 10 },
  empty: { fontSize: 9, color: MUTED, fontStyle: "italic", marginBottom: 6 },
  card: { borderLeftWidth: 3, borderRadius: 6, paddingVertical: 8, paddingHorizontal: 10, marginBottom: 8 },
  cardTitle: { fontFamily: "Helvetica-Bold", fontSize: 11 },
  titleRow: { flexDirection: "row", alignItems: "flex-start" },
  status: { borderRadius: 6, paddingVertical: 1.5, paddingHorizontal: 6, marginLeft: 8, fontSize: 8, fontFamily: "Helvetica-Bold" },
  subLabel: { fontSize: 7.5, letterSpacing: 0.8, color: MUTED, textTransform: "uppercase", marginBottom: 1 },
  summaryDivider: { borderTopWidth: 1, borderTopColor: LINE, marginTop: 4, paddingTop: 4 },
  cardText: { marginTop: 3 },
  needs: { marginTop: 5, padding: 5, borderRadius: 4, backgroundColor: "#ffffff" },
  needsLabel: { fontSize: 7.5, fontFamily: "Helvetica-Bold", color: MUTED, marginBottom: 2 },
  needsText: { fontSize: 9.5 },
  meta: { fontSize: 8.5, color: MUTED, marginTop: 5 },
  notes: { marginTop: 6, paddingTop: 5, borderTopWidth: 1, borderTopColor: LINE },
  note: { fontSize: 9, marginTop: 3 },
  noteAuthor: { fontFamily: "Helvetica-Bold" },
  compare: { flexDirection: "row", marginTop: 6 },
  compareCol: { flex: 1, borderWidth: 1, borderColor: LINE, borderRadius: 6, padding: 7 },
  compareLabel: { fontSize: 7.5, letterSpacing: 0.8, color: MUTED, textTransform: "uppercase", marginBottom: 3 },
  removed: { backgroundColor: RB.red[100], color: RB.red[800], textDecoration: "line-through" },
  added: { backgroundColor: RB.green[100], color: RB.green[800] },
  footer: { position: "absolute", bottom: 24, left: 44, right: 44, fontSize: 7.5, color: MUTED },
});

export type SpacePdfProps = {
  lang: Locale;
  dict: Dictionary;
  space: SpaceDetail;
  negotiated: NegotiationLogEntry[];
  /** Space notes the viewer can read. */
  notes: SpaceNote[];
  viewerId: string;
  generatedAt: Date;
};

/** Notes' colours in the PDF palette ("pink" is the soft red, as on screen). */
const NOTE_HUE: Record<NoteColor, keyof typeof RB> = {
  yellow: "yellow",
  pink: "red",
  blue: "blue",
  green: "green",
  violet: "violet",
  orange: "orange",
};

function fill(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, String(value)), template);
}

function RainbowBar() {
  return (
    <View style={s.rainbow}>
      {RAINBOW_ORDER.map((hue) => (
        <View key={hue} style={{ flex: 1, backgroundColor: RB[hue][300] }} />
      ))}
    </View>
  );
}

/** One side of a word diff as nested Text runs. */
function DiffText({ before, after, side }: { before: string; after: string; side: "before" | "after" }) {
  const parts = diffWords(before, after);
  return (
    <Text>
      {parts.map((part, index) => {
        if (part.kind === "same") return <Text key={index}>{part.text}</Text>;
        if (side === "before" && part.kind === "removed") {
          return (
            <Text key={index} style={s.removed}>
              {part.text}
            </Text>
          );
        }
        if (side === "after" && part.kind === "added") {
          return (
            <Text key={index} style={s.added}>
              {part.text}
            </Text>
          );
        }
        return null;
      })}
    </Text>
  );
}

export function SpacePdf({ lang, dict, space, negotiated, notes, viewerId, generatedAt }: SpacePdfProps) {
  const t = dict.pdf;
  const bondText = (types: string[], label: string | null) =>
    [label, ...types.map((key) => dict.bonds.labels[key as keyof typeof dict.bonds.labels] ?? key)]
      .filter(Boolean)
      .join(", ");
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" });
  const shortDate = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" });
  const titleOf = new Map(space.agreements.map((a) => [a.id, a.title]));
  const wordOf = new Map(space.safeWords.map((w) => [w.id, w.word]));
  const quote = (text: string) => (lang === "es" ? `«${text}»` : `“${text}”`);
  // "Comes from “A” · Conditions “B”, “C”" for one agreement.
  const linksText = (agreementId: string) =>
    LINK_RELATIONS.map((relation) => {
      const titles = linksOf(space.links, agreementId)
        .filter((l) => relationFrom(l, agreementId) === relation)
        .map((l) => titleOf.get(otherEnd(l, agreementId)))
        .filter((title): title is string => Boolean(title));
      return titles.length ? `${dict.links.relations[relation]} ${titles.map(quote).join(", ")}` : null;
    })
      .filter(Boolean)
      .join(" · ");
  const nameOf = (id: string | null) =>
    id ? displayName(space.members.find((m) => m.user_id === id)?.profile) : "—";
  const viewer = nameOf(viewerId);
  const byCategory = (category: AgreementCategory) => space.agreements.filter((a) => a.category === category);
  // Only what the space uses (the data layer already leaves the rest out).
  const withNegotiated = space.categories.includes("negotiable");
  const statusCount = STATUSES.map((status) => ({
    status,
    count: space.agreements.filter((a) => agreementStatus(a) === status).length,
  }));

  return (
    <Document title={space.name} author={viewer} creator={dict.common.appName} producer={dict.common.appName} language={lang}>
      <Page size="A4" style={s.page}>
        {/* Fixed elements go first so react-pdf repeats them on every page. */}
        <Text style={s.footer} fixed>
          {fill(t.footer, { name: viewer })}
        </Text>
        <RainbowBar />
        <Text style={s.brand}>{dict.common.appName}</Text>
        <Text style={s.title}>{space.name}</Text>
        <Text style={s.subtitle}>
          {dict.spaces.kinds[space.kind]} · {fill(t.generatedOn, { date: date.format(generatedAt) })}
        </Text>
        {space.relationship_types.length + space.custom_relationship_types.length > 0 ? (
          <Text style={s.subtitle}>
            {[
              ...space.relationship_types.map((key) => dict.spaces.relationshipTypes.labels[key]),
              ...space.custom_relationship_types,
            ].join(" · ")}
          </Text>
        ) : null}
        {space.description ? <Text style={s.description}>{space.description}</Text> : null}

        <View style={s.box}>
          <Text style={s.boxTitle}>{fill(t.members, { count: space.members.length })}</Text>
          <View style={s.row}>
            {space.members.map((member, index) => {
              const hue = RAINBOW_ORDER[index % RAINBOW_ORDER.length];
              return (
                <Text key={member.user_id} style={[s.pill, { backgroundColor: RB[hue][100], color: RB[hue][800] }]}>
                  {displayName(member.profile)}
                  {member.role === "owner" ? ` · ${t.owner}` : ""}
                </Text>
              );
            })}
          </View>
          {space.bonds.map((bond) => (
            <Text key={`${bond.user_a}-${bond.user_b}`} style={s.bondLine}>
              {nameOf(bond.user_a)} ↔ {nameOf(bond.user_b)}: {bondText(bond.types, bond.label)}
            </Text>
          ))}
        </View>

        {space.externals.length > 0 ? (
          <View style={s.box}>
            <Text style={s.boxTitle}>{fill(t.externals, { count: space.externals.length })}</Text>
            {space.externals.map((person) => (
              <View key={person.id} style={{ marginBottom: 4 }}>
                <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 9.5 }}>
                  {person.name}
                  {person.note ? <Text style={{ fontFamily: "Helvetica", color: MUTED }}> · {person.note}</Text> : null}
                </Text>
                {person.bonds.map((b) => (
                  <Text key={b.user_id} style={s.bondLine}>
                    {nameOf(b.user_id)}: {bondText(b.types, null)}
                    {b.name ? ` (${b.name})` : ""}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        ) : null}

        {space.safeWords.length > 0 ? (
          <View style={s.box}>
            <Text style={s.boxTitle}>{fill(t.safeWords, { count: space.safeWords.length })}</Text>
            {space.safeWords.map((word) => (
              <Text key={word.id} style={{ fontFamily: "Helvetica-Bold", fontSize: 9.5, marginBottom: 4 }}>
                {word.word}
                <Text style={{ fontFamily: "Helvetica", color: MUTED }}> · {word.detail}</Text>
              </Text>
            ))}
          </View>
        ) : null}

        <View style={s.box}>
          <Text style={s.boxTitle}>{t.summary}</Text>
          {space.categories.map((category) => (
            <View key={category} style={s.summaryRow}>
              <Text>{dict.agreements.categories[category].label}</Text>
              <Text style={{ color: MUTED }}>{byCategory(category).length}</Text>
            </View>
          ))}
          {withNegotiated ? (
            <View style={s.summaryRow}>
              <Text>{dict.negotiated.title}</Text>
              <Text style={{ color: MUTED }}>{negotiated.length}</Text>
            </View>
          ) : null}
          {statusCount.some((row) => row.count > 0) ? (
            <View style={s.summaryDivider}>
              <Text style={s.subLabel}>{t.status}</Text>
              {statusCount.map(({ status, count }) => (
                <View key={status} style={s.summaryRow}>
                  <Text>{dict.history.status[status]}</Text>
                  <Text style={{ color: MUTED }}>{count}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {space.categories.map((category, index) => {
          const hue = CATEGORY_HUE[category];
          const copy = dict.agreements.categories[category];
          const agreements = byCategory(category);
          return (
            <View key={category} break={index === 0}>
              <View style={s.sectionHeader} minPresenceAhead={60}>
                <View style={[s.sectionChip, { backgroundColor: RB[hue][300] }]} />
                <Text style={s.sectionTitle}>
                  {copy.label} <Text style={{ color: MUTED, fontFamily: "Helvetica" }}>· {agreements.length}</Text>
                </Text>
              </View>
              <Text style={s.sectionHint}>{copy.concept}</Text>
              {agreements.length === 0 ? (
                <Text style={s.empty}>{dict.agreements.empty}</Text>
              ) : (
                agreements.map((agreement) => (
                  <AgreementCard
                    key={agreement.id}
                    agreement={agreement}
                    hue={hue}
                    dict={dict}
                    nameOf={nameOf}
                    externalNames={agreement.externalIds
                      .map((id) => space.externals.find((e) => e.id === id)?.name)
                      .filter((name): name is string => Boolean(name))}
                    links={linksText(agreement.id)}
                    safeWords={agreement.safeWords
                      .map((w) => wordOf.get(w.safeWordId))
                      .filter((word): word is string => Boolean(word))
                      .map(quote)
                      .join(", ")}
                    shortDate={shortDate}
                    memberIds={space.members.map((m) => m.user_id)}
                    customValues={space.valueTags}
                  />
                ))
              )}
            </View>
          );
        })}

        {withNegotiated ? (
          <View break>
            <View style={s.sectionHeader}>
              <View style={[s.sectionChip, { backgroundColor: RB.green[300] }]} />
              <Text style={s.sectionTitle}>
                {dict.negotiated.title} <Text style={{ color: MUTED, fontFamily: "Helvetica" }}>· {negotiated.length}</Text>
              </Text>
            </View>
            <Text style={s.sectionHint}>{dict.negotiated.hint}</Text>
            {negotiated.length === 0 ? (
              <Text style={s.empty}>{dict.negotiated.empty}</Text>
            ) : (
              negotiated.map((entry) => (
                <View key={entry.id} style={[s.card, { borderLeftColor: RB.green[300], backgroundColor: RB.green[50] }]} wrap={false}>
                  <Text style={s.cardTitle}>{entry.agreement_title}</Text>
                  <Text style={s.meta}>{shortDate.format(new Date(entry.created_at))}</Text>
                  <View style={s.compare}>
                    {(["before", "after"] as const).map((side, index) => (
                      <View key={side} style={[s.compareCol, { backgroundColor: "#ffffff", marginLeft: index ? 6 : 0 }]}>
                        <Text style={s.compareLabel}>{side === "before" ? dict.negotiated.before : dict.negotiated.after}</Text>
                        <Text style={{ fontFamily: "Helvetica-Bold" }}>
                          <DiffText before={entry.old_title} after={entry.new_title} side={side} />
                        </Text>
                        {entry.old_description || entry.new_description ? (
                          <Text style={{ marginTop: 3, fontSize: 9 }}>
                            <DiffText before={entry.old_description ?? ""} after={entry.new_description ?? ""} side={side} />
                          </Text>
                        ) : null}
                        {entry.old_needs || entry.new_needs ? (
                          <View style={{ marginTop: 4 }}>
                            <Text style={s.needsLabel}>{dict.agreements.needsField}</Text>
                            <Text style={{ fontSize: 9 }}>
                              <DiffText before={entry.old_needs ?? ""} after={entry.new_needs ?? ""} side={side} />
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    ))}
                  </View>
                  <Text style={s.meta}>
                    {dict.negotiated.proposedBy}: {nameOf(entry.proposer_id)} · {dict.negotiated.acceptedBy}:{" "}
                    {entry.accepted_by.map((id) => nameOf(id)).join(", ")}
                  </Text>
                </View>
              ))
            )}
          </View>
        ) : null}

        {notes.length > 0 ? (
          <View break>
            <View style={s.sectionHeader}>
              <View style={[s.sectionChip, { backgroundColor: RB.yellow[300] }]} />
              <Text style={s.sectionTitle}>{fill(t.notes, { count: notes.length })}</Text>
            </View>
            <Text style={s.sectionHint}>{dict.spaceNotes.hint}</Text>
            {notes.map((note) => {
              const hue = NOTE_HUE[note.color];
              const names = note.participantIds.map((id) => nameOf(id));
              const audience =
                note.visibility === "space"
                  ? names.length > 0
                    ? fill(dict.spaceNotes.withPeople, { names: names.join(", ") })
                    : dict.spaceNotes.forSpace
                  : names.length > 0
                    ? fill(dict.spaceNotes.onlyPeople, { names: [nameOf(note.authorId), ...names].join(", ") })
                    : dict.spaceNotes.onlyAuthor;
              const linked = note.agreementIds.flatMap((id) => (titleOf.has(id) ? [titleOf.get(id)!] : []));
              return (
                <View key={note.id} style={[s.card, { borderLeftColor: RB[hue][300], backgroundColor: RB[hue][50] }]}>
                  {note.pinned ? <Text style={s.subLabel}>{t.pinnedNote}</Text> : null}
                  {parseNoteBody(note.body).map((line, index) =>
                    line.kind === "item" ? (
                      <Text key={index} style={{ fontSize: 9.5, marginTop: 1 }}>
                        {line.checked ? "[x]" : "[ ]"} {line.text}
                      </Text>
                    ) : line.text.trim() ? (
                      <Text key={index} style={{ fontSize: 9.5, marginTop: 1 }}>
                        {line.text}
                      </Text>
                    ) : null,
                  )}
                  {linked.length > 0 ? (
                    <Text style={s.meta}>
                      {dict.spaceNotes.linkedAgreements}: {linked.join(" · ")}
                    </Text>
                  ) : null}
                  <Text style={s.meta}>
                    {nameOf(note.authorId)} · {shortDate.format(new Date(note.createdAt))} · {audience}
                  </Text>
                  {note.replies.length > 0 ? (
                    <View style={s.notes}>
                      {note.replies.map((reply) => (
                        <Text key={reply.id} style={s.note}>
                          <Text style={s.noteAuthor}>{nameOf(reply.authorId)}: </Text>
                          {reply.body}
                        </Text>
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

      </Page>
    </Document>
  );
}

function AgreementCard({
  agreement,
  hue,
  dict,
  nameOf,
  externalNames,
  links,
  safeWords,
  shortDate,
  memberIds,
  customValues,
}: {
  agreement: Agreement;
  hue: Hue;
  dict: Dictionary;
  nameOf: (id: string | null) => string;
  externalNames: string[];
  /** Its links to other agreements, already written out; empty for none. */
  links: string;
  /** Its safe words, already written out; empty for none. */
  safeWords: string;
  shortDate: Intl.DateTimeFormat;
  /** Space members, for "no stance yet" on principles. */
  memberIds: string[];
  /** The space's own value labels (catalog values are translated). */
  customValues: SpaceValueTag[];
}) {
  // Never print private notes, not even the viewer's own.
  const notes = agreement.notes.filter((note) => !note.is_private);
  const people = takesParticipants(agreement.category)
    ? [agreement.author_id, ...agreement.participants.map((p) => p.user_id)].map((id) => nameOf(id)).join(", ")
    : null;
  const names = (ids: string[]) => ids.map((id) => nameOf(id)).join(", ");

  // Status, as in the app: who confirmed the current text and who is missing.
  const status = agreementStatus(agreement);
  const parties = agreementParties(agreement);
  const confirmed = parties.filter((id) => agreement.confirmedBy.includes(id));
  const missing = parties.filter((id) => !agreement.confirmedBy.includes(id));
  const statusLine =
    status === "review"
      ? dict.history.statusHint.review
      : status === "accepted"
        ? `${dict.pdf.confirmedBy}: ${names(confirmed)}`
        : status === "proposed"
          ? [
              fill(dict.history.progress, { done: confirmed.length, total: parties.length }),
              confirmed.length > 0 ? `${dict.pdf.confirmedBy}: ${names(confirmed)}` : null,
              fill(dict.history.waitingFor, { names: names(missing) }),
            ]
              .filter(Boolean)
              .join(" · ")
          : null;

  // Review date: upcoming, trial end, or already due.
  const rd = dict.reviewDate;
  const reviewDay = agreement.reviewOn ? shortDate.format(new Date(`${agreement.reviewOn}T00:00:00Z`)) : null;
  const reviewLine = agreement.reviewPending
    ? [agreement.isTrial ? rd.trialEnded : rd.due, reviewDay].filter(Boolean).join(" · ")
    : reviewDay
      ? fill(agreement.isTrial ? rd.trialUntil : rd.reviewOn, { date: reviewDay })
      : null;

  // Principles: their values and each member's stance.
  const values = agreement.valueTags
    .map((tag) =>
      tag.catalog_key
        ? dict.values.catalogLabels[tag.catalog_key]
        : (customValues.find((v) => v.id === tag.custom_tag_id)?.label ?? ""),
    )
    .filter(Boolean);
  const stances = agreement.stances;
  const noStance = memberIds.filter((id) => !stances.some((st) => st.user_id === id));

  return (
    <View
      style={[s.card, { borderLeftColor: RB[hue][300], backgroundColor: RB[hue][50] }]}
      wrap={notes.length + stances.length > 3}
    >
      <View style={s.titleRow}>
        <Text style={[s.cardTitle, { flex: 1 }]}>{agreement.title}</Text>
        {status ? (
          <Text
            style={[s.status, { backgroundColor: RB[STATUS_HUE[status]][100], color: RB[STATUS_HUE[status]][800] }]}
          >
            {dict.history.status[status]}
          </Text>
        ) : null}
      </View>
      {agreement.description ? <Text style={s.cardText}>{agreement.description}</Text> : null}
      {agreement.needs ? (
        <View style={s.needs}>
          <Text style={s.needsLabel}>{dict.agreements.needsField}</Text>
          <Text style={s.needsText}>{agreement.needs}</Text>
        </View>
      ) : null}
      <Text style={s.meta}>
        {dict.agreements.by} {displayName(agreement.author)}
        {people ? ` · ${dict.pdf.involved}: ${people}` : ""}
        {externalNames.length > 0 ? ` · ${dict.externals.affects}: ${externalNames.join(", ")}` : ""}
      </Text>
      {statusLine ? <Text style={s.meta}>{statusLine}</Text> : null}
      {reviewLine ? <Text style={s.meta}>{reviewLine}</Text> : null}
      {values.length > 0 ? (
        <Text style={s.meta}>
          {dict.values.tagsLabel}: {values.join(", ")}
        </Text>
      ) : null}
      {links ? (
        <Text style={s.meta}>
          {dict.links.pdf}: {links}
        </Text>
      ) : null}
      {safeWords ? (
        <Text style={s.meta}>
          {dict.safeWords.pickerGroup}: {safeWords}
        </Text>
      ) : null}
      {agreement.visibility === "involved" ? (
        <Text style={s.meta}>
          {dict.agreements.visibilityPdf}: {dict.agreements.visibility.involved}
        </Text>
      ) : null}
      {stances.length > 0 ? (
        <View style={s.notes}>
          <Text style={s.subLabel}>{dict.values.othersTitle}</Text>
          {stances.map((stance) => (
            <Text key={stance.user_id} style={s.note}>
              <Text style={s.noteAuthor}>{nameOf(stance.user_id)}</Text>
              <Text style={{ color: MUTED }}>: </Text>
              <Text style={{ color: RB[STANCE_HUE[stance.stance]][800] }}>{dict.values.stances[stance.stance]}</Text>
              {stance.comment ? <Text style={{ color: MUTED }}> “{stance.comment}”</Text> : null}
            </Text>
          ))}
          {noStance.length > 0 ? (
            <Text style={[s.note, { color: MUTED }]}>{fill(dict.values.pending, { names: names(noStance) })}</Text>
          ) : null}
        </View>
      ) : null}
      {notes.length > 0 ? (
        <View style={s.notes}>
          {notes.map((note) => (
            <Text key={note.id} style={s.note}>
              <Text style={s.noteAuthor}>{displayName(note.author)}</Text>
              <Text style={{ color: MUTED }}> · {shortDate.format(new Date(note.created_at))}: </Text>
              {note.body}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}
