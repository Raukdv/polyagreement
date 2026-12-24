import "server-only";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { diffWords } from "@/lib/diff";
import { linksOf, otherEnd, relationFrom } from "@/lib/links";
import {
  AGREEMENT_CATEGORIES,
  LINK_RELATIONS,
  displayName,
  takesParticipants,
  type Agreement,
  type AgreementCategory,
  type NegotiationLogEntry,
  type SpaceDetail,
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
  cardText: { marginTop: 3 },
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
  viewerId: string;
  generatedAt: Date;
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

export function SpacePdf({ lang, dict, space, negotiated, viewerId, generatedAt }: SpacePdfProps) {
  const t = dict.pdf;
  const bondText = (types: string[], label: string | null) =>
    [label, ...types.map((key) => dict.bonds.labels[key as keyof typeof dict.bonds.labels] ?? key)]
      .filter(Boolean)
      .join(", ");
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" });
  const shortDate = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" });
  const titleOf = new Map(space.agreements.map((a) => [a.id, a.title]));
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

        <View style={s.box}>
          <Text style={s.boxTitle}>{t.summary}</Text>
          {AGREEMENT_CATEGORIES.map((category) => (
            <View key={category} style={s.summaryRow}>
              <Text>{dict.agreements.categories[category].label}</Text>
              <Text style={{ color: MUTED }}>{byCategory(category).length}</Text>
            </View>
          ))}
          <View style={s.summaryRow}>
            <Text>{dict.negotiated.title}</Text>
            <Text style={{ color: MUTED }}>{negotiated.length}</Text>
          </View>
        </View>

        {AGREEMENT_CATEGORIES.map((category) => {
          const hue = CATEGORY_HUE[category];
          const copy = dict.agreements.categories[category];
          const agreements = byCategory(category);
          return (
            <View key={category} break={category === "base"}>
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
                    shortDate={shortDate}
                  />
                ))
              )}
            </View>
          );
        })}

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
  shortDate,
}: {
  agreement: Agreement;
  hue: Hue;
  dict: Dictionary;
  nameOf: (id: string | null) => string;
  externalNames: string[];
  /** Its links to other agreements, already written out; empty for none. */
  links: string;
  shortDate: Intl.DateTimeFormat;
}) {
  // Never print private notes, not even the viewer's own.
  const notes = agreement.notes.filter((note) => !note.is_private);
  const people = takesParticipants(agreement.category)
    ? [agreement.author_id, ...agreement.participants.map((p) => p.user_id)].map((id) => nameOf(id)).join(", ")
    : null;

  return (
    <View style={[s.card, { borderLeftColor: RB[hue][300], backgroundColor: RB[hue][50] }]} wrap={notes.length > 3}>
      <Text style={s.cardTitle}>{agreement.title}</Text>
      {agreement.description ? <Text style={s.cardText}>{agreement.description}</Text> : null}
      <Text style={s.meta}>
        {dict.agreements.by} {displayName(agreement.author)}
        {people ? ` · ${dict.pdf.involved}: ${people}` : ""}
        {externalNames.length > 0 ? ` · ${dict.externals.affects}: ${externalNames.join(", ")}` : ""}
      </Text>
      {links ? (
        <Text style={s.meta}>
          {dict.links.pdf}: {links}
        </Text>
      ) : null}
      {agreement.visibility === "involved" ? (
        <Text style={s.meta}>
          {dict.agreements.visibilityPdf}: {dict.agreements.visibility.involved}
        </Text>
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
