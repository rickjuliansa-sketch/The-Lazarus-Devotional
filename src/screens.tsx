import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addDays, DayInfo, dayInfo, fmt, gregorianToJDN, MONTHS, todayYMD, WEEKDAYS, YMD } from './calendar';
import { clock, currentHour, Hour, HOURS, TRISAGION } from './hours';
import { readingsFor, Reading } from './readings';
import { DailyEpistleGospel } from './lectionary-view';
import { RemindersSettings } from './reminders-view';
import { MORE_THEMES, saintsFor, Section, sectionTitle, SECTIONS, WEEKDAY_REFLECTIONS } from './content';
import { BackButton, Body, Label, Note, Panel, Passage, Reveal, Station, TextLink, Title } from './components';
import { Halo, OrthodoxCross, Rule } from './ornaments';
import { colors, fonts, seasonColor, type } from './theme';

function useNow(): Date {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** The prayers of the Trisagion, with "(three times)" set as a red rubric. */
function Prayers() {
  return (
    <View style={{ marginTop: 6 }}>
      {TRISAGION.map((p, i) => {
        const m = p.match(/^(.*?)\s*(\(three times\))$/);
        return (
          <Text key={i} style={st.prayer}>
            {m ? m[1] : p}
            {m ? <Text style={st.rubric}>{'  '}{m[2]}</Text> : null}
          </Text>
        );
      })}
    </View>
  );
}

const CLOSING = TRISAGION[TRISAGION.length - 1];

/* ------------------------------ Today ------------------------------ */

export function TodayScreen({ date, setDate }: { date: YMD; setDate: (d: YMD) => void }) {
  const now = useNow();
  const day = dayInfo(date);
  const isToday = gregorianToJDN(date) === gregorianToJDN(todayYMD(now));
  const hour = currentHour(now);
  const saints = saintsFor(day.julian.m, day.julian.d);
  const reflection = WEEKDAY_REFLECTIONS[day.weekday];
  const accent = seasonColor(day.season);

  return (
    <View>
      <DateHeading day={day} isToday={isToday} accent={accent} onMove={(n) => setDate(addDays(date, n))} />
      {!isToday ? <TextLink center text="Return to today" onPress={() => setDate(todayYMD())} /> : null}
      <Rule color={accent} spacing={22} />

      <Panel>
        <Label center>Prayer of the Hour</Label>
        <Title center>{hour.name}</Title>
        <Text style={st.hourTime}>{clock(hour.from)} – {clock(hour.to)}</Text>
        <Body center>{hour.theme}</Body>
        <Reveal closed="Begin with the opening prayers" open="Close the opening prayers">
          <Prayers />
        </Reveal>
        <Passage book="Psalms" ch={hour.featured} heading={`Psalm ${hour.featured}`} preview={3} more="Read the whole psalm" />
      </Panel>

      <Rule mark="diamond" />

      <View style={{ alignItems: 'center' }}>
        <Halo />
        <Label center>Commemorated today</Label>
        {saints.length ? (
          saints.map((x) => (
            <View key={x.name} style={{ marginBottom: 8, alignItems: 'center' }}>
              <Title center>{x.name}</Title>
              <Body center>{x.line}</Body>
              {x.verify ? <Note center>Feast date to be checked against the Moscow Patriarchate calendar.</Note> : null}
            </View>
          ))
        ) : (
          <Body center soft italic>The saints of {fmt(day.julian, false)} are still being written.</Body>
        )}
      </View>

      <Rule mark="diamond" />

      <Station label="The readings">
        <DailyEpistleGospel day={day} />
        {readingsFor(day).map((r) => (
          <ReadingBlock key={r.title} reading={r} />
        ))}
      </Station>

      <Rule mark="diamond" />

      <Station label="Reflection" title={reflection.theme}>
        <Body>{reflection.text}</Body>
      </Station>

      <View style={st.closing}>
        <OrthodoxCross size={30} color={colors.cinnabar} weight={1.3} />
        <Text style={st.closingText}>{CLOSING}</Text>
      </View>

      <Text style={st.colophon}>
        Scripture: Brenton’s English Septuagint (1844) and the World English Bible, both public domain. Readings follow the Russian Orthodox lectionary. Saints shown are sample entries for this preview.
      </Text>
    </View>
  );
}

function DateHeading({ day, isToday, accent, onMove }: { day: DayInfo; isToday: boolean; accent: string; onMove: (n: number) => void }) {
  return (
    <View style={st.dateRow}>
      <Arrow dir="‹" label="Previous day" onPress={() => onMove(-1)} />
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Label center color={colors.inkSoft}>{WEEKDAYS[day.weekday]}{isToday ? ' · Today' : ''}</Label>
        <Text style={st.julian} accessibilityRole="header">{fmt(day.julian, false)}</Text>
        <Text style={st.civil}>Old Calendar · civil date {fmt(day.gregorian)}</Text>
        {day.season ? (
          <View style={st.seasonRow}>
            <OrthodoxCross size={14} color={accent} weight={1.5} />
            <Text style={[st.season, { color: accent }]}>{day.season}</Text>
          </View>
        ) : null}
      </View>
      <Arrow dir="›" label="Next day" onPress={() => onMove(1)} />
    </View>
  );
}

function Arrow({ dir, label, onPress }: { dir: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [st.arrowBtn, pressed && { opacity: 0.5 }]}>
      <Text style={st.arrow}>{dir}</Text>
    </Pressable>
  );
}

/** One reading of the interim plan: the first chapter shown, the rest behind a reveal. */
function ReadingBlock({ reading }: { reading: Reading }) {
  const [first, ...rest] = reading.chapters;
  const psalm = reading.book === 'Psalms';
  return (
    <View style={{ marginBottom: 18 }}>
      <Title>{reading.title}</Title>
      <Text style={st.subtitle}>{reading.subtitle}</Text>
      <Passage
        book={reading.book}
        ch={first}
        heading={psalm && rest.length ? `Psalm ${first}` : undefined}
        preview={4}
        more={psalm ? 'Read the whole psalm' : 'Read the whole chapter'}
      />
      {rest.length ? (
        <Reveal closed={`Continue the kathisma: Psalms ${rest[0]}–${rest[rest.length - 1]}`} open="Close the kathisma">
          {rest.map((c) => (
            <Passage key={c} book={reading.book} ch={c} heading={`Psalm ${c}`} />
          ))}
        </Reveal>
      ) : null}
    </View>
  );
}

/* ------------------------------- Pray ------------------------------ */

export function PrayScreen() {
  const now = useNow();
  const current = currentHour(now);
  const [open, setOpen] = useState<string | null>(current.key);

  return (
    <View>
      <View style={{ alignItems: 'center' }}>
        <Label center>The Hours</Label>
        <Text style={st.pageTitle} accessibilityRole="header">Prayer through the day</Text>
        <Body center soft italic>The Church sanctifies the day with a cycle of prayer. Choose an hour to pray its psalm.</Body>
      </View>
      <Rule />

      {HOURS.map((h) => (
        <HourRow key={h.key} hour={h} isNow={h.key === current.key} open={open === h.key} toggle={() => setOpen(open === h.key ? null : h.key)} />
      ))}

      <Rule mark="diamond" />

      <Station label="Opening prayers" title="The Trisagion prayers">
        <Body soft italic>Said at the beginning of every hour, and whenever we pray alone.</Body>
        <Prayers />
      </Station>

      <Rule mark="diamond" />

      <Station label="Daily reminders">
        <RemindersSettings />
      </Station>
    </View>
  );
}

function HourRow({ hour, isNow, open, toggle }: { hour: Hour; isNow: boolean; open: boolean; toggle: () => void }) {
  return (
    <View style={st.hourRow}>
      <Pressable onPress={toggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ pressed }) => [st.hourHead, pressed && { opacity: 0.6 }]}>
        <View style={{ width: 26, alignItems: 'center' }}>
          {isNow ? <OrthodoxCross size={18} color={colors.cinnabar} weight={1.5} /> : <View style={st.hourDot} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[st.hourName, isNow && { color: colors.cinnabar }]}>{hour.name}</Text>
          <Text style={st.hourMeta}>{clock(hour.from)} – {clock(hour.to)}{isNow ? ' · now' : ''}</Text>
        </View>
        <Text style={st.chev}>{open ? '–' : '+'}</Text>
      </Pressable>
      {open ? (
        <View style={{ paddingLeft: 26, paddingBottom: 14 }}>
          <Body>{hour.theme}</Body>
          <Note>Psalms of this hour: {hour.psalms.join(', ')} (Septuagint numbering)</Note>
          <Passage book="Psalms" ch={hour.featured} heading={`Psalm ${hour.featured}`} preview={4} more="Read the whole psalm" />
        </View>
      ) : null}
    </View>
  );
}

/* ----------------------------- Library ----------------------------- */

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

function meaningLine(x: Section): string {
  return `${x.romanisation ? `${x.romanisation} · ` : ''}“${x.meaning}”`;
}

/** The title in its "Word – English title" form, with the word set large. */
function SectionTitleText({ section, size }: { section: Section; size: number }) {
  return (
    <Text accessibilityLabel={sectionTitle(section)}>
      <Text style={[st.word, { fontSize: size, lineHeight: size * 1.2 }]}>{section.word}</Text>
      <Text style={st.wordEn}>{' – '}{section.title}</Text>
    </Text>
  );
}

export function LibraryScreen({ open }: { open: (s: Section) => void }) {
  return (
    <View>
      <View style={{ alignItems: 'center' }}>
        <Label center>The Library</Label>
        <Text style={st.pageTitle} accessibilityRole="header">Eight sections</Text>
      </View>
      <Rule />
      {SECTIONS.map((x, i) => (
        <Pressable
          key={x.key}
          onPress={() => open(x)}
          accessibilityRole="button"
          accessibilityLabel={`${sectionTitle(x)}. ${x.meaning}`}
          style={({ pressed }) => [st.libRow, i === 0 && { borderTopWidth: 1 }, pressed && { backgroundColor: colors.vellum }]}
        >
          <Text style={st.numeral}>{NUMERALS[i]}</Text>
          <View style={{ flex: 1 }}>
            <SectionTitleText section={x} size={26} />
            <Text style={st.meaning}>{meaningLine(x)}</Text>
          </View>
          <Text style={st.chev}>›</Text>
        </Pressable>
      ))}
      <View style={{ marginTop: 30 }}>
        <Label>Further themes</Label>
        <Body soft>{MORE_THEMES.join(' · ')}</Body>
        <Note>These will get their own titles later.</Note>
      </View>
    </View>
  );
}

export function SectionScreen({ section, back }: { section: Section; back: () => void }) {
  return (
    <View>
      <BackButton text="Library" onPress={back} />
      <View style={{ alignItems: 'center', marginTop: 16 }}>
        <Text style={{ textAlign: 'center' }} accessibilityRole="header">
          <SectionTitleText section={section} size={36} />
        </Text>
        <Text style={[st.meaning, { textAlign: 'center' }]}>{meaningLine(section)}</Text>
      </View>
      <Rule />
      <Body>{section.intro}</Body>
      <View style={{ marginTop: 30 }}>
        <Label>In preparation</Label>
        {section.planned.map((p) => (
          <View key={p} style={st.plannedRow}>
            <View style={st.plannedMark} />
            <Text style={st.planned}>{p}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/* ----------------------------- Calendar ---------------------------- */

export function CalendarScreen({ pick }: { pick: (d: YMD) => void }) {
  const t = todayYMD();
  const [ym, setYm] = useState({ y: t.y, m: t.m });
  const first: YMD = { y: ym.y, m: ym.m, d: 1 };
  const firstInfo = dayInfo(first);
  const daysInMonth = new Date(ym.y, ym.m, 0).getDate();
  const cells: (YMD | null)[] = [...Array(firstInfo.weekday).fill(null)];
  for (let d = 1; d <= daysInMonth; d++) cells.push({ y: ym.y, m: ym.m, d });
  while (cells.length % 7) cells.push(null);
  const move = (n: number) => {
    const m0 = ym.m - 1 + n;
    setYm({ y: ym.y + Math.floor(m0 / 12), m: ((m0 % 12) + 12) % 12 + 1 });
  };

  return (
    <View>
      <View style={st.dateRow}>
        <Arrow dir="‹" label="Previous month" onPress={() => move(-1)} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Label center color={colors.inkSoft}>The Calendar</Label>
          <Text style={st.pageTitle} accessibilityRole="header">{MONTHS[ym.m - 1]} {ym.y}</Text>
        </View>
        <Arrow dir="›" label="Next month" onPress={() => move(1)} />
      </View>
      <Rule spacing={18} />
      <View style={st.grid}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => (
          <Text key={i} style={st.gridHead}>{w}</Text>
        ))}
        {cells.map((c, i) => {
          if (!c) return <View key={i} style={st.cell} />;
          const info = dayInfo(c);
          const today = c.d === t.d && c.m === t.m && c.y === t.y;
          const feast = saintsFor(info.julian.m, info.julian.d).length > 0;
          return (
            <Pressable
              key={i}
              style={({ pressed }) => [st.cell, today && st.cellToday, pressed && { opacity: 0.6 }]}
              onPress={() => pick(c)}
              accessibilityRole="button"
              accessibilityLabel={`${fmt(c)}, Old Calendar ${fmt(info.julian)}${feast ? ', a saint is commemorated' : ''}`}
            >
              <Text style={[st.cellG, info.weekday === 0 && { color: colors.cinnabar }]}>{c.d}</Text>
              <Text style={st.cellJ}>{info.julian.d}</Text>
              <View style={{ height: 12, justifyContent: 'center' }}>
                {feast ? <OrthodoxCross size={10} color={colors.goldDeep} weight={2} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Note center>Large number: civil date. Small number: Old Calendar. A small cross marks a saint in this preview. Tap a day to open it.</Note>
      <Rule mark="diamond" />
      <Station label={`Pascha ${ym.y}`}>
        <Text style={st.paschaDate}>{fmt(dayInfo({ y: ym.y, m: 4, d: 1 }).pascha)}</Text>
        <Note>The Old Calendar is 13 days behind the civil calendar until 2100.</Note>
      </Station>
    </View>
  );
}

/* ------------------------------ Styles ----------------------------- */

const st = StyleSheet.create({
  dateRow: { flexDirection: 'row', alignItems: 'center' },
  arrowBtn: { width: 44, height: 64, alignItems: 'center', justifyContent: 'center' },
  arrow: { fontFamily: fonts.body, fontSize: 38, color: colors.cinnabar, marginTop: -6 },
  julian: { fontFamily: fonts.display, fontSize: type.display + 4, lineHeight: 46, color: colors.ink },
  civil: { fontFamily: fonts.italic, fontSize: 16, color: colors.inkSoft, marginTop: 2, textAlign: 'center' },
  seasonRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  season: { fontFamily: fonts.caps, fontSize: 13, letterSpacing: 1.6, marginLeft: 8 },
  hourTime: { fontFamily: fonts.italic, fontSize: 16, color: colors.inkSoft, textAlign: 'center', marginBottom: 8 },
  subtitle: { fontFamily: fonts.italic, fontSize: 16, color: colors.inkSoft },
  prayer: { fontFamily: fonts.body, fontSize: type.body, lineHeight: 26, color: colors.ink, marginBottom: 12 },
  rubric: { fontFamily: fonts.italic, color: colors.cinnabar, fontSize: 15 },
  closing: { alignItems: 'center', marginTop: 44, paddingHorizontal: 12 },
  closingText: { fontFamily: fonts.displayItalic, fontSize: 22, lineHeight: 30, color: colors.cinnabar, textAlign: 'center', marginTop: 14 },
  colophon: { fontFamily: fonts.italic, fontSize: 13, lineHeight: 19, color: colors.inkSoft, textAlign: 'center', marginTop: 40, opacity: 0.9 },
  pageTitle: { fontFamily: fonts.display, fontSize: 32, lineHeight: 40, color: colors.ink, textAlign: 'center', marginBottom: 6 },
  hourRow: { borderBottomWidth: 1, borderBottomColor: colors.rule },
  hourHead: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 8 },
  hourDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.gold },
  hourName: { fontFamily: fonts.display, fontSize: 23, color: colors.ink },
  hourMeta: { fontFamily: fonts.italic, fontSize: 15, color: colors.inkSoft },
  chev: { fontFamily: fonts.body, fontSize: 28, color: colors.gold, paddingLeft: 10 },
  libRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderColor: colors.rule, minHeight: 72 },
  numeral: { fontFamily: fonts.caps, fontSize: 13, color: colors.goldDeep, width: 40, letterSpacing: 1 },
  word: { fontFamily: fonts.display, color: colors.ink },
  wordEn: { fontFamily: fonts.body, fontSize: 18, color: colors.cinnabar },
  meaning: { fontFamily: fonts.italic, fontSize: 15, color: colors.inkSoft, marginTop: 4 },
  plannedRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  plannedMark: { width: 6, height: 6, backgroundColor: colors.gold, transform: [{ rotate: '45deg' }], marginRight: 14 },
  planned: { flex: 1, fontFamily: fonts.body, fontSize: type.body, lineHeight: 24, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  gridHead: { width: `${100 / 7}%`, textAlign: 'center', fontFamily: fonts.caps, fontSize: 12, color: colors.inkSoft, paddingVertical: 8 },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingTop: 6, paddingBottom: 2, minHeight: 58 },
  cellToday: { backgroundColor: colors.goldLeaf, borderWidth: 1, borderColor: colors.gold },
  cellG: { fontFamily: fonts.bodyMedium, fontSize: 19, color: colors.ink },
  cellJ: { fontFamily: fonts.body, fontSize: 12, color: colors.cinnabar, marginTop: -2 },
  paschaDate: { fontFamily: fonts.display, fontSize: 26, color: colors.ink },
});
