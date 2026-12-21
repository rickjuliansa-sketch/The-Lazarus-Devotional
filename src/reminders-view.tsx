import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Body, Note } from './components';
import { clock } from './hours';
import {
  applySettings, DEFAULT_SETTINGS, ensurePermission, loadSettings, ReminderSettings,
  remindersSupported, SAINT_HOURS, VERSE_HOURS,
} from './reminders';
import { colors, fonts } from './theme';
import { needsHomeScreen, pushAvailable, pushIsOn, PushResult, sendSchedule, turnOffPush, turnOnPush } from './push';
import { Button } from './components';

type Kind = 'verse' | 'saint';

export function RemindersSettings() {
  const [s, setS] = useState<ReminderSettings>(DEFAULT_SETTINGS);
  const [denied, setDenied] = useState(false);
  const [web, setWeb] = useState<'checking' | 'off' | 'on'>('checking');
  const [result, setResult] = useState<PushResult | null>(null);

  useEffect(() => {
    loadSettings().then(setS);
    if (!remindersSupported) pushIsOn().then((on) => setWeb(on ? 'on' : 'off'));
  }, []);

  const update = async (kind: Kind, patch: Partial<ReminderSettings[Kind]>) => {
    const next = { ...s, [kind]: { ...s[kind], ...patch } };
    if (patch.on && remindersSupported) {
      const ok = await ensurePermission();
      setDenied(!ok);
      if (!ok) return;
    }
    setS(next);
    await applySettings(next);
    if (!remindersSupported) sendSchedule().catch(() => {});
  };

  if (!remindersSupported) {
    if (web === 'checking') return null;
    if (web === 'off') {
      return (
        <View>
          <Body>Get reminders on your phone: Our calendar, birthdays, today’s moment, memories, and if you like the verse and saint of the day.</Body>
          {needsHomeScreen() || result === 'home-screen' ? (
            <Note>On iPhone, first add the app to your home screen: in Safari tap Share, then “Add to Home Screen”. Open the app from the home screen and come back here.</Note>
          ) : null}
          {!pushAvailable() && !needsHomeScreen() ? (
            <Note>This browser can’t show notifications. On iPhone use Safari (iOS 16.4 or newer) and add the app to your home screen; on Android use Chrome.</Note>
          ) : (
            <View style={{ marginTop: 10 }}>
              <Button text="Turn on reminders" onPress={async () => { const r = await turnOnPush(); setResult(r); if (r === 'on') setWeb('on'); }} />
            </View>
          )}
          {result === 'denied' ? <Note>Notifications are blocked for this app. You can allow them in your phone’s settings.</Note> : null}
          {result === 'failed' ? <Note>That didn’t work just now. Check you are online and try again.</Note> : null}
        </View>
      );
    }
    return (
      <View>
        <Body soft>Reminders are on for this phone. Our calendar, birthdays, today’s moment and memories are included. They can arrive up to about 15 minutes early or late.</Body>
        <Row title="Verse of the day" detail="The opening words of the day’s Gospel." on={s.verse.on} hour={s.verse.hour} hours={VERSE_HOURS} onToggle={(on) => update('verse', { on })} onHour={(hour) => update('verse', { hour })} />
        <Row title="Saint of the day" detail="An invitation to read about the saint we remember." on={s.saint.on} hour={s.saint.hour} hours={SAINT_HOURS} onToggle={(on) => update('saint', { on })} onHour={(hour) => update('saint', { hour })} />
        <Row title="Today’s moment" detail="A nudge at the day’s surprise time." on={!!s.moment?.on} hour={0} hours={[]} onToggle={async (on) => { const next = { ...s, moment: { on } }; setS(next); await applySettings(next); sendSchedule().catch(() => {}); }} onHour={() => {}} />
        <Button quiet text="Turn off reminders on this phone" onPress={async () => { await turnOffPush(); setWeb('off'); }} />
      </View>
    );
  }

  return (
    <View>
      <Row
        title="Verse of the day"
        detail="The opening words of the day’s Gospel."
        on={s.verse.on}
        hour={s.verse.hour}
        hours={VERSE_HOURS}
        onToggle={(on) => update('verse', { on })}
        onHour={(hour) => update('verse', { hour })}
      />
      <Row
        title="Saint of the day"
        detail="An invitation to read about the saint we remember."
        on={s.saint.on}
        hour={s.saint.hour}
        hours={SAINT_HOURS}
        onToggle={(on) => update('saint', { on })}
        onHour={(hour) => update('saint', { hour })}
      />
      {denied ? <Note>Reminders are turned off for this app in your phone’s settings. You can allow them there.</Note> : null}
    </View>
  );
}

function Row(p: {
  title: string; detail: string; on: boolean; hour: number; hours: number[];
  onToggle: (on: boolean) => void; onHour: (h: number) => void;
}) {
  return (
    <View style={st.row}>
      <View style={st.head}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={st.title}>{p.title}</Text>
          <Text style={st.detail}>{p.detail}</Text>
        </View>
        <Switch
          value={p.on}
          onValueChange={p.onToggle}
          trackColor={{ true: colors.gold, false: colors.rule }}
          thumbColor={colors.cream}
          accessibilityLabel={`${p.title} reminder`}
        />
      </View>
      {p.on && p.hours.length ? (
        <View style={st.hours}>
          {p.hours.map((h) => (
            <Pressable
              key={h}
              onPress={() => p.onHour(h)}
              accessibilityRole="button"
              accessibilityState={{ selected: h === p.hour }}
              style={[st.chip, h === p.hour && st.chipOn]}
            >
              <Text style={[st.chipText, h === p.hour && st.chipTextOn]}>{clock(h)}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  row: { paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.rule },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  title: { fontFamily: fonts.display, fontSize: 20, color: colors.cream },
  detail: { fontFamily: fonts.italic, fontSize: 15, color: colors.creamSoft, marginTop: 2 },
  hours: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, gap: 8 },
  chip: { minHeight: 40, minWidth: 64, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.gold, borderRadius: 20 },
  chipOn: { backgroundColor: colors.wine, borderColor: colors.goldText },
  chipText: { fontFamily: fonts.body, fontSize: 16, color: colors.cream },
  chipTextOn: { color: colors.goldBright },
});
