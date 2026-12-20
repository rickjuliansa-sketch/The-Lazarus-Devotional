import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addDays, dayInfo, fmt, gregorianToJDN, MONTHS, todayYMD, WEEKDAYS, YMD } from './calendar';
import { clock, currentHour, TRISAGION } from './hours';
import { readingsFor } from './readings';
import { MORE_THEMES, saintsFor, Section, sectionTitle, SECTIONS, WEEKDAY_REFLECTIONS } from './content';
import { Body, Card, LinkButton, Note, Passage } from './components';
import { colors, serif } from './theme';

function useNow(): Date {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/* ------------------------------ Today ------------------------------ */

export function TodayScreen({ date, setDate }: { date: YMD; setDate: (d: YMD) => void }) {
  const now = useNow();
  const day = dayInfo(date);
  const isToday = gregorianToJDN(date) === gregorianToJDN(todayYMD(now));
  const hour = currentHour(now);
  const [prayersOpen, setPrayersOpen] = useState(false);
  const saints = saintsFor(day.julian.m, day.julian.d);
  const reflection = WEEKDAY_REFLECTIONS[day.weekday];
  const readings = readingsFor(day);

  return (
    <View>
      <View style={st.dateRow}>
        <Pressable onPress={() => setDate(addDays(date, -1))} hitSlop={10} accessibilityLabel="Previous day">
          <Text style={st.arrow}>‹</Text>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={st.weekday}>{WEEKDAYS[day.weekday]}{isToday ? ' · Today' : ''}</Text>
          <Text style={st.julian}>{fmt(day.julian, false)}</Text>
          <Text style={st.gregorian}>Old Calendar · civil date {fmt(day.gregorian)}</Text>
          {day.season ? <Text style={st.season}>{day.season}</Text> : null}
        </View>
        <Pressable onPress={() => setDate(addDays(date, 1))} hitSlop={10} accessibilityLabel="Next day">
          <Text style={st.arrow}>›</Text>
        </Pressable>
      </View>
      {!isToday ? <View style={{ alignItems: 'center', marginBottom: 10 }}><LinkButton text="Back to today" onPress={() => setDate(todayYMD())} /></View> : null}

      <Card label="Prayer of the Hour" title={hour.name} accent>
        <Body muted>{clock(hour.from)} – {clock(hour.to)}</Body>
        <Body>{hour.theme}</Body>
        <Passage book="Psalms" ch={hour.featured} heading={`Psalm ${hour.featured}`} preview={5} />
        <Note>Psalms of this hour: {hour.psalms.join(', ')} (Septuagint numbering)</Note>
        <LinkButton text={prayersOpen ? 'Hide opening prayers' : 'Opening prayers (Trisagion)'} onPress={() => setPrayersOpen(!prayersOpen)} />
        {prayersOpen ? TRISAGION.map((p, i) => <Body key={i}>{p}</Body>) : null}
      </Card>

      <Card label="Saint of the day">
        {saints.length ? (
          saints.map((x) => (
            <View key={x.name} style={{ marginBottom: 6 }}>
              <Text style={st.saint}>{x.name}</Text>
              <Body>{x.line}</Body>
              {x.verify ? <Note>Feast date to verify against the Moscow Patriarchate calendar.</Note> : null}
            </View>
          ))
        ) : (
          <Body muted>The saints for {fmt(day.julian, false)} are still being written.</Body>
        )}
        <Note>Sample entries for this preview. The full list of 100 saints is on its way.</Note>
      </Card>

      <Card label="Readings">
        {readings.map((r) => (
          <View key={r.title} style={{ marginBottom: 10 }}>
            <Text style={st.saint}>{r.title}</Text>
            <Body muted>{r.subtitle}</Body>
            {r.chapters.map((c, i) => (
              <Passage key={c} book={r.book} ch={c} preview={i === 0 ? 4 : 0} heading={r.book === 'Psalms' ? `Psalm ${c}` : undefined} />
            ))}
          </View>
        ))}
        <View style={st.placeholder}>
          <Text style={st.saint}>Epistle and Gospel of the day</Text>
          <Body muted>Coming soon. These follow the Church’s yearly cycle and need a New Testament text.</Body>
        </View>
        <Note>Old Testament text: Brenton’s English Septuagint (1844), public domain.</Note>
      </Card>

      <Card label="Reflection" title={reflection.theme}>
        <Body>{reflection.text}</Body>
      </Card>
    </View>
  );
}

/* ----------------------------- Sections ---------------------------- */

export function SectionsScreen({ open }: { open: (s: Section) => void }) {
  return (
    <View>
      <Text style={st.pageTitle}>Sections</Text>
      {SECTIONS.map((x) => (
        <Pressable key={x.key} onPress={() => open(x)} style={({ pressed }) => [st.row, pressed && { opacity: 0.6 }]} accessibilityRole="button">
          <View style={{ flex: 1 }}>
            <Text style={st.rowTitle}>{sectionTitle(x)}</Text>
            <Text style={st.rowSub}>{x.romanisation ? `${x.romanisation} · ` : ''}“{x.meaning}”</Text>
          </View>
          <Text style={st.chev}>›</Text>
        </Pressable>
      ))}
      <Card label="More themes">
        <Body>{MORE_THEMES.join(' · ')}</Body>
        <Note>These will get their own titles later.</Note>
      </Card>
    </View>
  );
}

export function SectionScreen({ section, back }: { section: Section; back: () => void }) {
  return (
    <View>
      <LinkButton text="‹ Sections" onPress={back} />
      <Text style={[st.pageTitle, { marginTop: 10 }]}>{sectionTitle(section)}</Text>
      <Text style={st.rowSub}>{section.romanisation ? `${section.romanisation} · ` : ''}“{section.meaning}”</Text>
      <Card>
        <Body>{section.intro}</Body>
      </Card>
      <Card label="Coming soon">
        {section.planned.map((p) => (
          <Text key={p} style={st.planned}>• {p}</Text>
        ))}
      </Card>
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
        <Pressable onPress={() => move(-1)} hitSlop={10}><Text style={st.arrow}>‹</Text></Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={st.pageTitle}>{MONTHS[ym.m - 1]} {ym.y}</Text>
          <Text style={st.gregorian}>Big number: civil date · small red number: Old Calendar</Text>
        </View>
        <Pressable onPress={() => move(1)} hitSlop={10}><Text style={st.arrow}>›</Text></Pressable>
      </View>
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
            <Pressable key={i} style={[st.cell, today && st.cellToday]} onPress={() => pick(c)} accessibilityLabel={`${fmt(c)}, Old Calendar ${fmt(info.julian)}`}>
              <Text style={st.cellG}>{c.d}</Text>
              <Text style={st.cellJ}>{info.julian.d}</Text>
              {feast ? <View style={st.dot} /> : <View style={{ height: 5 }} />}
            </Pressable>
          );
        })}
      </View>
      <Card label="This year">
        <Body>Pascha (Easter) {ym.y}: {fmt(dayInfo({ y: ym.y, m: 4, d: 1 }).pascha)}</Body>
        <Note>The Old Calendar is 13 days behind the civil calendar until 2100. A dot marks a day with a saint in this preview.</Note>
      </Card>
    </View>
  );
}

const st = StyleSheet.create({
  dateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  arrow: { fontSize: 34, color: colors.wine, paddingHorizontal: 12 },
  weekday: { fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.muted, fontWeight: '600' },
  julian: { fontFamily: serif, fontSize: 30, color: colors.ink, marginTop: 2 },
  gregorian: { fontSize: 13, color: colors.muted, marginTop: 2, textAlign: 'center' },
  season: { marginTop: 6, fontSize: 13, color: colors.wine, fontWeight: '600' },
  saint: { fontFamily: serif, fontSize: 18, color: colors.ink },
  placeholder: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 },
  pageTitle: { fontFamily: serif, fontSize: 26, color: colors.ink, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.line, padding: 16, marginBottom: 10 },
  rowTitle: { fontFamily: serif, fontSize: 19, color: colors.ink },
  rowSub: { fontSize: 13, color: colors.muted, marginTop: 3, marginBottom: 10 },
  chev: { fontSize: 26, color: colors.gold },
  planned: { fontSize: 16, lineHeight: 26, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: 6, marginBottom: 14 },
  gridHead: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 12, color: colors.muted, fontWeight: '700', paddingVertical: 6 },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 6, borderRadius: 10 },
  cellToday: { backgroundColor: colors.goldSoft },
  cellG: { fontSize: 17, color: colors.ink },
  cellJ: { fontSize: 11, color: colors.wine },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.gold, marginTop: 2 },
});
