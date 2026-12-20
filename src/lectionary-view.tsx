import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import type { DayInfo } from './calendar';
import { DailyReading, pericopeText, readingsForJDN } from './lectionary';
import { Label, Note, s, TextLink } from './components';
import { colors } from './theme';
import { ReadAloud } from './speech';

function heading(r: DailyReading): string {
  if (r.kind === 'Old Testament') return `${r.service} · Old Testament`;
  return r.kind;
}

function ReadingText({ pericope, preview = 3 }: { pericope: number; preview?: number }) {
  const [open, setOpen] = useState(false);
  const verses = pericopeText(pericope);
  const shown = open ? verses : verses.slice(0, preview);
  let lastCh = verses[0]?.[0];
  return (
    <View>
      <Text style={s.scripture}>
        {shown.map(([ch, v, t]) => {
          const newCh = ch !== lastCh;
          lastCh = ch;
          return (
            <Text key={`${ch}:${v}`}>
              <Text style={s.verseNo}>{newCh ? `${ch}:${v} ` : `${v} `}</Text>
              {t}{' '}
            </Text>
          );
        })}
      </Text>
      {verses.length > preview ? (
        <TextLink text={open ? 'Show less' : 'Read the whole passage  ›'} onPress={() => setOpen(!open)} />
      ) : null}
    </View>
  );
}

/** The day's Epistle and Gospel (and Lenten Old Testament readings). */
export function DailyEpistleGospel({ day }: { day: DayInfo }) {
  const readings = useMemo(() => readingsForJDN(day.jdn), [day.jdn]);
  if (!readings.length) {
    return (
      <View style={{ marginTop: 18 }}>
        <Note>There are no set Epistle and Gospel readings for this day.</Note>
      </View>
    );
  }
  return (
    <View style={{ marginBottom: 26 }}>
      {readings.map((r) => (
        <View key={`${r.kind}-${r.pericope}`} style={{ marginTop: 22 }}>
          <Label color={r.kind === 'Gospel' ? colors.ember : colors.goldText}>{heading(r)}</Label>
          <Text style={s.passageHead}>{r.display}</Text>
          {r.label ? <Note>{r.label === 'Departed' ? 'For the departed' : `For ${r.label}`}</Note> : null}
          <ReadAloud text={() => `${r.kind === 'Old Testament' ? 'The reading' : `The ${r.kind}`}: ${r.display}. ${pericopeText(r.pericope).map((v) => v[2]).join(' ')}`} />
          <ReadingText pericope={r.pericope} />
        </View>
      ))}
    </View>
  );
}
