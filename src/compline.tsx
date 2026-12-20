// "Before sleep": Small Compline in a simple form for lay people at home.
// Larger text, dimmer colours, one calm path from beginning to end.
// Texts: the Trisagion prayers (hours.ts), Psalms 50, 69 and 142 from Brenton,
// the Creed (traditional English wording, without the filioque), the Jesus Prayer.

import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { dayInfo, todayYMD } from './calendar';
import { TRISAGION } from './hours';
import { chapter } from './readings';
import { saintsFor } from './content';
import { SAINTS } from './library';
import { Label, TextLink, trisagionText, TrisagionPrayers } from './components';
import { SaintBody } from './library-view';
import { namesText, NamesToPray, useNames, useNamesInPrayer } from './names';
import { OrthodoxCross, Rule, SeasonMotif } from './ornaments';
import { JESUS_PRAYER } from './rope';
import { ReadAloud } from './speech';
import { colors, fonts } from './theme';

/** The Nicene-Constantinopolitan Creed, in the common traditional English wording. */
export const CREED = [
  'I believe in one God, the Father Almighty, Maker of heaven and earth, and of all things visible and invisible.',
  'And in one Lord Jesus Christ, the Son of God, the Only-begotten, begotten of the Father before all ages; Light of Light, true God of true God, begotten, not made; of one essence with the Father, by whom all things were made;',
  'who for us men and for our salvation came down from heaven, and was incarnate of the Holy Spirit and the Virgin Mary, and became man;',
  'and was crucified also for us under Pontius Pilate, and suffered, and was buried;',
  'and arose again on the third day according to the Scriptures;',
  'and ascended into heaven, and sits at the right hand of the Father;',
  'and shall come again with glory to judge the living and the dead, whose kingdom shall have no end.',
  'And in the Holy Spirit, the Lord, the Giver of Life, who proceeds from the Father; who with the Father and the Son together is worshipped and glorified; who spoke by the prophets.',
  'In one Holy, Catholic, and Apostolic Church.',
  'I acknowledge one baptism for the remission of sins.',
  'I look for the resurrection of the dead, and the life of the age to come. Amen.',
];

const PSALMS: [number, string][] = [
  [50, 'Psalm 50 (51 in the Hebrew numbering): “Have mercy upon me, O God.”'],
  [69, 'Psalm 69 (70): “Draw nigh, O God, to my help.”'],
  [142, 'Psalm 142 (143): “Cause me to hear your mercy in the morning.”'],
];

const BLESSING = TRISAGION[0];
const BODY = 20;
const LINE = 32;

function Verses({ ch }: { ch: number }) {
  return (
    <Text style={st.scripture}>
      {chapter('Psalms', ch).map(([v, t]) => (
        <Text key={v}>
          <Text style={st.verseNo}>{v} </Text>
          {t}{' '}
        </Text>
      ))}
    </Text>
  );
}

function Part({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View>
      <Rule mark="diamond" color={colors.gold} spacing={26} />
      <Label color={colors.goldText}>{label}</Label>
      {children}
    </View>
  );
}

/** The day's saint with a written life, or a life chosen for the night. */
function SaintForTonight() {
  const day = dayInfo(todayYMD());
  const today = saintsFor(day.julian.m, day.julian.d).find((x) => x.saint)?.saint;
  const saint = today ?? SAINTS[((day.jdn % SAINTS.length) + SAINTS.length) % SAINTS.length];
  const [open, setOpen] = useState(false);
  if (!saint) return null;
  return (
    <View>
      <Text style={st.saintName}>{saint.name}</Text>
      <Text style={st.rubric}>{today ? 'Commemorated today.' : 'A life for tonight.'}</Text>
      {open ? <SaintBody saint={saint} /> : null}
      <TextLink text={open ? 'Close the life' : 'Read the life slowly  ›'} onPress={() => setOpen(!open)} />
    </View>
  );
}

function fullText(namesLine: string): string {
  return [
    trisagionText(true),
    ...PSALMS.map(([n]) => `Psalm ${n}. ${chapter('Psalms', n).map((v) => v[1]).join(' ')}`),
    'The Creed.',
    ...CREED,
    namesLine,
    JESUS_PRAYER,
    JESUS_PRAYER,
    JESUS_PRAYER,
    BLESSING,
  ].filter(Boolean).join('\n');
}

export function BeforeSleep({ openRope }: { openRope: () => void }) {
  const { items } = useNames();
  const [showNames] = useNamesInPrayer();
  const withNames = showNames && items.length > 0;

  return (
    <View>
      <View style={{ alignItems: 'center' }}>
        <View style={{ marginBottom: 10, opacity: 0.6 }}>
          <SeasonMotif day={dayInfo(todayYMD())} size={44} />
        </View>
        <Label center color={colors.goldText}>Small Compline</Label>
        <Text style={st.title} accessibilityRole="header">Before sleep</Text>
        <Text style={st.sub}>A simple form of the evening office, to pray at home before the icons. Dim the lights and go slowly.</Text>
        <ReadAloud center label="Listen to the whole office" text={() => fullText(withNames ? namesText(items) : '')} />
      </View>

      <Part label="The beginning">
        <TrisagionPrayers omitLast size={BODY} color={colors.creamSoft} />
      </Part>

      {PSALMS.map(([n, note]) => (
        <Part key={n} label={`Psalm ${n}`}>
          <Text style={st.rubric}>{note}</Text>
          <Verses ch={n} />
        </Part>
      ))}

      <Part label="The Creed">
        <Text style={st.rubric}>The Symbol of Faith of Nicaea and Constantinople.</Text>
        {CREED.map((l, i) => (
          <Text key={i} style={st.line}>{l}</Text>
        ))}
      </Part>

      {withNames ? (
        <Part label="Remember, O Lord">
          <NamesToPray large />
        </Part>
      ) : null}

      <Part label="As you lie down">
        <Text style={st.prayer}>{JESUS_PRAYER}</Text>
        <Text style={st.rubric}>Say it slowly, again and again, until sleep comes.</Text>
        <TextLink text="Pray with the rope  ›" onPress={openRope} />
      </Part>

      <Part label="Read a saint’s life slowly">
        <SaintForTonight />
      </Part>

      <View style={st.closing}>
        <OrthodoxCross size={28} color={colors.goldText} weight={1.3} />
        <Text style={st.closingText}>{BLESSING}</Text>
      </View>
      <Text style={st.colophon}>Psalms from the Modern Brenton Septuagint (Brenton, 1844, updated and modernized; public domain / CC0).</Text>
    </View>
  );
}

const st = StyleSheet.create({
  title: { fontFamily: fonts.display, fontSize: 34, lineHeight: 42, color: colors.goldText, textAlign: 'center' },
  sub: { fontFamily: fonts.italic, fontSize: 18, lineHeight: 27, color: colors.creamSoft, textAlign: 'center', marginTop: 4, marginBottom: 8 },
  rubric: { fontFamily: fonts.italic, fontSize: 17, lineHeight: 25, color: colors.ember, marginBottom: 10, opacity: 0.9 },
  scripture: { fontFamily: fonts.body, fontSize: BODY, lineHeight: LINE, color: colors.creamSoft },
  verseNo: { fontFamily: fonts.caps, fontSize: 12, color: colors.goldText },
  line: { fontFamily: fonts.body, fontSize: BODY, lineHeight: LINE, color: colors.creamSoft, marginBottom: 8 },
  prayer: { fontFamily: fonts.displayItalic, fontSize: 26, lineHeight: 34, color: colors.goldText, textAlign: 'center', marginVertical: 10 },
  saintName: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, color: colors.goldText },
  closing: { alignItems: 'center', marginTop: 40 },
  closingText: { fontFamily: fonts.displayItalic, fontSize: 22, lineHeight: 30, color: colors.ember, textAlign: 'center', marginTop: 12, opacity: 0.9 },
  colophon: { fontFamily: fonts.italic, fontSize: 13, color: colors.creamSoft, textAlign: 'center', marginTop: 34 },
});
