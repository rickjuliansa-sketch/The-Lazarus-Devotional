import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Label, Note, Reveal } from './components';
import { Rule } from './ornaments';
import { ReadAloud } from './speech';
import {
  Entry, Guide, LENGTH_LABEL, Quote, quoteSource, ReadMore, readMoreText, Saint, SAINTS, saintsByMonth, sectionContent, SectionContent, TimelineItem,
} from './library';
import { colors, fonts, glow, type } from './theme';

export type LibraryItem =
  | { kind: 'entry'; entry: Entry }
  | { kind: 'guide'; guide: Guide }
  | { kind: 'saint'; saint: Saint }
  | { kind: 'timeline' };

/* ------------------------------ Lists ------------------------------ */

function Row({ title, sub, onPress }: { title: string; sub?: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [st.row, pressed && { backgroundColor: colors.panel }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={st.rowTitle}>{title}</Text>
        {sub ? <Text style={st.rowSub} numberOfLines={2}>{sub}</Text> : null}
      </View>
      <Text style={st.chev}>›</Text>
    </Pressable>
  );
}

// Display names for theme keys; a new key in the content shows up on its own,
// capitalised, in the order it first appears.
const THEME_LABELS: Record<string, string> = { scripture: 'Reading Scripture', creation: 'Creation & the seasons', money: 'Money & generosity', church: 'Church', healing: 'Confession, therapy & counselling' };
const themeLabel = (t: string, c?: SectionContent) => c?.themes?.find((x) => x.key === t)?.name ?? THEME_LABELS[t] ?? t.charAt(0).toUpperCase() + t.slice(1);
function themeKeys(c: SectionContent): string[] {
  const keys: string[] = (c.themes ?? []).map((x) => x.key);
  for (const x of [...c.entries, ...(c.guides ?? [])]) if (x.theme && !keys.includes(x.theme)) keys.push(x.theme);
  return keys;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Everything a section holds, as a calm list of things to read. */
export function SectionItems({ sectionKey, open }: { sectionKey: string; open: (item: LibraryItem) => void }) {
  if (sectionKey === 'saints') {
    return (
      <View style={{ marginTop: 24 }}>
        <Note>{SAINTS.length} lives, in the order of the church year (Julian calendar).</Note>
        {saintsByMonth().map((g) => (
          <View key={g.month} style={{ marginTop: 16 }}>
            <Label>{MONTHS[g.month - 1] ?? 'Other days'}</Label>
            {g.saints.map((s) => (
              <Row key={s.id} title={s.name} sub={[s.title, s.lived].filter(Boolean).join(' · ')} onPress={() => open({ kind: 'saint', saint: s })} />
            ))}
          </View>
        ))}
      </View>
    );
  }
  const c = sectionContent(sectionKey);
  if (!c) return null;
  const themed = c.entries.some((e) => e.theme);
  const groups = themed
    ? themeKeys(c).map((t) => ({ name: themeLabel(t, c), entries: c.entries.filter((e) => e.theme === t), guides: (c.guides ?? []).filter((g) => g.theme === t) }))
    : [{ name: 'To read', entries: c.entries, guides: [] as Guide[] }];
  const otherGuides = themed ? (c.guides ?? []).filter((g) => !g.theme) : c.guides ?? [];
  return (
    <View>
      {c.timeline?.length ? (
        <View style={{ marginTop: 24 }}>
          <Label>Timeline</Label>
          <Row title="From the apostles to today" sub={`${c.timeline.length} councils, Fathers and events`} onPress={() => open({ kind: 'timeline' })} />
        </View>
      ) : null}
      {groups.map((g) => (
        <View key={g.name} style={{ marginTop: 24 }}>
          <Label>{g.name}</Label>
          {g.entries.map((e) => (
            <Row key={e.id} title={e.title} sub={[e.kind === 'science' ? 'Research' : '', e.length ? LENGTH_LABEL[e.length] : ''].filter(Boolean).join(' · ') || undefined} onPress={() => open({ kind: 'entry', entry: e })} />
          ))}
          {g.guides.map((x) => (
            <Row key={x.id} title={x.title} sub="Practical guide" onPress={() => open({ kind: 'guide', guide: x })} />
          ))}
        </View>
      ))}
      {otherGuides.length ? (
        <View style={{ marginTop: 24 }}>
          <Label>Practical guides</Label>
          {otherGuides.map((x) => (
            <Row key={x.id} title={x.title} sub={x.intro} onPress={() => open({ kind: 'guide', guide: x })} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------ Pieces ----------------------------- */

export function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n\s*\n/).map((p, i) => (
        <Body key={i}>{p.trim()}</Body>
      ))}
    </>
  );
}

export function QuoteBlock({ q }: { q: Quote }) {
  return (
    <View style={st.quote}>
      <Text style={st.quoteText}>“{q.text.replace(/^[“"]|[”"]$/g, '')}”</Text>
      <Text style={st.quoteBy}>{quoteSource(q)}</Text>
      {q.translation || q.translator ? <Text style={st.quoteTr}>Translation: {q.translation ?? q.translator}</Text> : null}
      {q.source_url ? (
        <Pressable onPress={() => Linking.openURL(q.source_url!)} accessibilityRole="link" hitSlop={6}>
          <Text style={st.quoteLink}>Read the source</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function ReadMoreList({ items }: { items?: ReadMore[] }) {
  if (!items?.length) return null;
  return (
    <View style={{ marginTop: 26 }}>
      <Label color={colors.goldText}>Read more</Label>
      {items.map((r, i) => (
        <Text key={i} style={st.readMore}>• {readMoreText(r)}</Text>
      ))}
    </View>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <Text style={st.partHead}>{children}</Text>;
}

/* ------------------------------ Pages ------------------------------ */

export function EntryView({ entry }: { entry: Entry }) {
  return (
    <View>
      <Text style={st.pageTitle} accessibilityRole="header">{entry.title}</Text>
      {entry.length || entry.kind ? <Text style={st.meta}>{[entry.kind === 'science' ? 'Research' : '', entry.length ? LENGTH_LABEL[entry.length] : ''].filter(Boolean).join(' · ')}</Text> : null}
      <Rule />
      <ReadAloud
        text={() => [entry.title, entry.short_answer, 'Where it comes from.', entry.where_it_comes_from, 'Why it matters.', entry.why_it_matters, entry.other_traditions ? 'Other traditions.' : '', entry.other_traditions ?? ''].filter(Boolean).join('\n')}
        label="Listen"
      />
      <Text style={st.lead}>{entry.short_answer}</Text>

      {entry.at_a_glance?.length ? (
        <View style={st.glance}>
          <Label color={colors.goldText}>At a glance</Label>
          {entry.at_a_glance.map((g) => (
            <View key={g.label} style={st.glanceRow}>
              <Text style={st.glanceLabel}>{g.label}</Text>
              <Text style={st.glanceValue}>{g.value}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {entry.quotes?.[0] ? <QuoteBlock q={entry.quotes[0]} /> : null}

      <Heading>Where it comes from</Heading>
      <Paragraphs text={entry.where_it_comes_from} />

      {entry.prayer_texts?.length ? (
        <View style={{ marginTop: 10 }}>
          {entry.prayer_texts.map((p) => (
            <View key={p.title} style={st.prayer}>
              <Text style={st.prayerTitle}>{p.title}</Text>
              <Paragraphs text={p.text} />
            </View>
          ))}
        </View>
      ) : null}

      {entry.countries?.length ? (
        <View style={{ marginTop: 14 }}>
          {entry.countries.map((c) => (
            <View key={c.name} style={st.country}>
              <Text style={st.countryRank}>{c.rank}</Text>
              <View style={{ flex: 1 }}>
                <Text style={st.countryName}>{c.name}</Text>
                <Text style={st.countryText}>{c.summary}</Text>
              </View>
            </View>
          ))}
          {entry.countries_note ? <Note>{entry.countries_note}</Note> : null}
        </View>
      ) : null}

      {entry.compare?.length ? (
        <View style={{ marginTop: 6 }}>
          <Heading>Side by side</Heading>
          {entry.compare.map((c) => (
            <View key={c.tradition} style={st.compareRow}>
              <Text style={st.countryName}>{c.tradition}</Text>
              <Text style={st.countryText}>{c.view}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {entry.quotes?.slice(1).map((q, i) => <QuoteBlock key={i} q={q} />)}

      <Heading>Why it matters</Heading>
      <Paragraphs text={entry.why_it_matters} />

      {entry.other_traditions ? (
        <View style={{ marginTop: 18 }}>
          <Reveal closed="How other Christians see it" open="Close">
            <Paragraphs text={entry.other_traditions} />
          </Reveal>
        </View>
      ) : null}

      <ReadMoreList items={entry.read_more} />
    </View>
  );
}

export function GuideView({ guide }: { guide: Guide }) {
  return (
    <View>
      <Label center>Practical guide</Label>
      <Text style={st.pageTitle} accessibilityRole="header">{guide.title}</Text>
      <Rule />
      <ReadAloud text={() => [guide.title, guide.intro, ...guide.steps.map((x, i) => `${i + 1}. ${x}`)].join('\n')} label="Listen" />
      <Text style={st.lead}>{guide.intro}</Text>
      {guide.steps.map((step, i) => (
        <View key={i} style={st.step}>
          <Text style={st.stepNo}>{i + 1}</Text>
          <Text style={st.stepText}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

export function SaintView({ saint }: { saint: Saint }) {
  return (
    <View>
      <Text style={st.pageTitle} accessibilityRole="header">{saint.name}</Text>
      {saint.title ? <Text style={st.meta}>{saint.title}</Text> : null}
      <Text style={st.meta}>{[saint.lived, saint.region].filter(Boolean).join(' · ')}</Text>
      <Rule />
      <SaintBody saint={saint} />
    </View>
  );
}

/** The life as plain text, for reading aloud. */
export function saintText(saint: Saint): string {
  return [saint.name, saint.short_answer, saint.where_it_comes_from, saint.why_it_matters].join('\n');
}

/** The life of a saint (used on its own page and opened in place on Today). */
export function SaintBody({ saint }: { saint: Saint }) {
  return (
    <View>
      <ReadAloud text={() => saintText(saint)} label="Listen to the life" />
      <Text style={st.lead}>{saint.short_answer}</Text>
      {saint.quote ? <QuoteBlock q={saint.quote} /> : null}
      <Heading>The story</Heading>
      <Paragraphs text={saint.where_it_comes_from} />
      <Heading>Why it matters</Heading>
      <Paragraphs text={saint.why_it_matters} />
      {saint.tradition_vs_history ? (
        <View style={{ marginTop: 18 }}>
          <Reveal closed="What history records and what tradition adds" open="Close">
            <Paragraphs text={saint.tradition_vs_history} />
          </Reveal>
        </View>
      ) : null}
      <ReadMoreList items={saint.read_more} />
    </View>
  );
}

const KIND_COLOR = { council: colors.ember, father: colors.goldText, event: colors.lapisLight } as const;

export function TimelineView() {
  const items: TimelineItem[] = [...(sectionContent('history')?.timeline ?? [])].sort((a, b) => a.sort - b.sort);
  return (
    <View>
      <Text style={st.pageTitle} accessibilityRole="header">From the apostles to today</Text>
      <Text style={st.meta}>Councils in red · Fathers and saints in gold · events in blue</Text>
      <Rule />
      {items.map((x, i) => (
        <View key={i} style={st.tlRow}>
          <View style={st.tlLeft}>
            <Text style={[st.tlDate, { color: KIND_COLOR[x.kind] }]}>{x.date}</Text>
          </View>
          <View style={[st.tlLine, { borderLeftColor: KIND_COLOR[x.kind] }]}>
            <Text style={st.tlTitle}>{x.title}</Text>
            <Text style={st.tlText}>{x.summary}</Text>
            {x.tradition_note ? <Text style={st.tlNote}>{x.tradition_note}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.rule },
  rowTitle: { fontFamily: fonts.display, fontSize: 21, lineHeight: 26, color: colors.cream },
  rowSub: { fontFamily: fonts.italic, fontSize: 15, lineHeight: 20, color: colors.creamSoft, marginTop: 2 },
  chev: { fontFamily: fonts.body, fontSize: 26, color: colors.gold, paddingLeft: 10 },
  pageTitle: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, color: colors.goldBright, textAlign: 'center', marginTop: 12, ...glow },
  meta: { fontFamily: fonts.italic, fontSize: 16, color: colors.creamSoft, textAlign: 'center', marginTop: 4 },
  lead: { fontFamily: fonts.bodyMedium, fontSize: 19, lineHeight: 29, color: colors.cream },
  partHead: { fontFamily: fonts.caps, fontSize: type.caps, letterSpacing: 2.2, textTransform: 'uppercase', color: colors.ember, marginTop: 30, marginBottom: 4 },
  quote: { marginVertical: 22, paddingVertical: 14, paddingHorizontal: 18, borderLeftWidth: 2, borderLeftColor: colors.gold, backgroundColor: colors.panel },
  quoteText: { fontFamily: fonts.displayItalic, fontSize: 21, lineHeight: 30, color: colors.goldBright },
  quoteBy: { fontFamily: fonts.caps, fontSize: 12, letterSpacing: 1.2, color: colors.goldText, marginTop: 10 },
  quoteTr: { fontFamily: fonts.italic, fontSize: 13, color: colors.creamSoft, marginTop: 4 },
  quoteLink: { fontFamily: fonts.italic, fontSize: 15, color: colors.ember, marginTop: 6 },
  readMore: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.cream, marginTop: 4 },
  prayer: { marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.rule },
  prayerTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.goldBright },
  country: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.rule },
  countryRank: { width: 34, fontFamily: fonts.caps, fontSize: 16, color: colors.ember, paddingTop: 2 },
  countryName: { fontFamily: fonts.display, fontSize: 19, color: colors.cream },
  countryText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.cream, marginTop: 2 },
  glance: { marginTop: 20, paddingVertical: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.rule, backgroundColor: colors.panel },
  glanceRow: { flexDirection: 'row', paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.rule },
  glanceLabel: { width: 118, paddingRight: 10, fontFamily: fonts.caps, fontSize: 12, letterSpacing: 1, color: colors.goldText, paddingTop: 3 },
  glanceValue: { flex: 1, fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.cream },
  compareRow: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.rule },
  step: { flexDirection: 'row', marginTop: 18 },
  stepNo: { width: 34, fontFamily: fonts.caps, fontSize: 18, color: colors.ember },
  stepText: { flex: 1, fontFamily: fonts.body, fontSize: type.body, lineHeight: 26, color: colors.cream },
  tlRow: { flexDirection: 'row' },
  tlLeft: { width: 78, paddingTop: 2, paddingRight: 8 },
  tlDate: { fontFamily: fonts.caps, fontSize: 13, letterSpacing: 0.5, textAlign: 'right' },
  tlLine: { flex: 1, borderLeftWidth: 2, paddingLeft: 14, paddingBottom: 22 },
  tlTitle: { fontFamily: fonts.display, fontSize: 19, lineHeight: 24, color: colors.cream },
  tlText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.cream, marginTop: 2 },
  tlNote: { fontFamily: fonts.italic, fontSize: 14, lineHeight: 20, color: colors.creamSoft, marginTop: 4 },
});
