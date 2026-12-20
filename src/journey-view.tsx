import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BackButton, Body, Label, ListRow, Note, PageHead, TextLink, Title } from './components';
import { firstParagraph, Journey, JourneyDay, journeyDayText } from './journeys';
import { Paragraphs, QuoteBlock } from './library-view';
import { Rule } from './ornaments';
import { ReadAloud } from './speech';
import { colors, fonts, type } from './theme';

/** The parts of one journey day: reflection, reading, practice, quote, prayer. */
function DayParts({ day, collapse }: { day: JourneyDay; collapse?: boolean }) {
  const [open, setOpen] = useState(!collapse);
  const { first, more } = firstParagraph(day.reflection);
  return (
    <View>
      <ReadAloud text={() => journeyDayText(day)} label="Listen" />
      {open ? <Paragraphs text={day.reflection} /> : <Body>{first}</Body>}
      {collapse && more ? <TextLink text={open ? 'Show less' : 'Continue  ›'} onPress={() => setOpen(!open)} /> : null}

      {day.reading ? (
        <View style={st.part}>
          <Label color={colors.goldText}>Reading</Label>
          <Text style={st.ref}>{day.reading.reference}</Text>
          {day.reading.note ? <Note>{day.reading.note}</Note> : null}
        </View>
      ) : null}

      {day.practice ? (
        <View style={st.part}>
          <Label>Practice</Label>
          <Body>{day.practice}</Body>
        </View>
      ) : null}

      {day.quote ? <QuoteBlock q={day.quote} /> : null}

      {day.prayer ? (
        <View style={st.part}>
          <Label>Prayer</Label>
          <Text style={st.prayerTitle}>{day.prayer.title}</Text>
          {day.prayer.text.split('\n').map((l, i) => (
            <Text key={i} style={st.prayerLine}>{l}</Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** The calm "Journey" station on Today. */
export function JourneyStation({ journey, day, onBrowse }: { journey: Journey; day: JourneyDay; onBrowse?: () => void }) {
  return (
    <View>
      <Label>{journey.title} · Day {day.day} of {journey.days.length}</Label>
      <Title>{day.title}</Title>
      {day.feast ? <Text style={st.feast}>{day.feast}</Text> : null}
      <DayParts day={day} collapse />
      {onBrowse ? <TextLink text={`All ${journey.days.length} days of the journey  ›`} onPress={onBrowse} /> : null}
    </View>
  );
}

/** A journey in the Library: its introduction and its days, opened one at a time. */
export function JourneyView({ journey, initialDay, top, exit }: { journey: Journey; initialDay?: number; top: () => void; exit: () => void }) {
  const [sel, setSel] = useState<number | null>(initialDay ?? null);
  const day = sel !== null ? journey.days.find((d) => d.day === sel) : undefined;

  if (day) {
    const prev = journey.days.find((d) => d.day === day.day - 1);
    const next = journey.days.find((d) => d.day === day.day + 1);
    const go = (n: number | null) => { setSel(n); top(); };
    return (
      <View>
        <BackButton text={journey.title} onPress={() => go(null)} />
        <View style={{ alignItems: 'center', marginTop: 12 }}>
          <Label center>Day {day.day} of {journey.days.length}</Label>
          <Text style={st.pageTitle} accessibilityRole="header">{day.title}</Text>
          {day.feast ? <Text style={[st.feast, { textAlign: 'center' }]}>{day.feast}</Text> : null}
        </View>
        <Rule />
        <DayParts day={day} />
        {!next ? (
          <View style={st.part}>
            <Label>At the end of the road</Label>
            <Paragraphs text={journey.closing} />
          </View>
        ) : null}
        <View style={st.pager}>
          {prev ? <TextLink text={`‹  Day ${prev.day}`} onPress={() => go(prev.day)} /> : <View />}
          {next ? <TextLink text={`Day ${next.day}  ›`} onPress={() => go(next.day)} /> : <View />}
        </View>
      </View>
    );
  }

  return (
    <View>
      <BackButton text="Library" onPress={exit} />
      <View style={{ marginTop: 12 }} />
      <PageHead label="A journey" title={journey.title} sub={journey.subtitle} />
      <Rule />
      <Paragraphs text={journey.intro} />
      <View style={{ marginTop: 24 }}>
        <Label>The days</Label>
        {journey.days.map((d, i) => (
          <ListRow key={d.day} first={i === 0} title={`${d.day}. ${d.title}`} sub={d.feast} onPress={() => { setSel(d.day); top(); }} />
        ))}
      </View>
    </View>
  );
}

/** The three journeys, as a row group in the Library. */
export function JourneyRows({ journeys, open }: { journeys: Journey[]; open: (j: Journey) => void }) {
  return (
    <View>
      {journeys.map((j, i) => (
        <Pressable
          key={j.id}
          onPress={() => open(j)}
          accessibilityRole="button"
          accessibilityLabel={`${j.title}. ${j.subtitle}`}
          style={({ pressed }) => [st.row, i === 0 && { borderTopWidth: 1 }, pressed && { backgroundColor: colors.panel }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={st.rowTitle}>{j.title}</Text>
            <Text style={st.rowSub}>{j.subtitle} · {j.days.length} days</Text>
          </View>
          <Text style={st.chev}>›</Text>
        </Pressable>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  feast: { fontFamily: fonts.italic, fontSize: 16, lineHeight: 22, color: colors.creamSoft, marginBottom: 6 },
  part: { marginTop: 22 },
  ref: { fontFamily: fonts.display, fontSize: 22, color: colors.goldText },
  prayerTitle: { fontFamily: fonts.display, fontSize: 21, color: colors.goldBright, marginBottom: 6 },
  prayerLine: { fontFamily: fonts.body, fontSize: type.body, lineHeight: 26, color: colors.cream, marginBottom: 8 },
  pageTitle: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, color: colors.goldBright, textAlign: 'center', marginBottom: 4 },
  pager: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 30 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.rule, minHeight: 64 },
  rowTitle: { fontFamily: fonts.display, fontSize: 23, color: colors.goldBright },
  rowSub: { fontFamily: fonts.italic, fontSize: 15, color: colors.creamSoft, marginTop: 2 },
  chev: { fontFamily: fonts.body, fontSize: 28, color: colors.gold, paddingLeft: 10 },
});
