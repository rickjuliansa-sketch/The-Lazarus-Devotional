// Today's moment: once a day, at a surprise time, each of you takes a photo of
// what is in front of you, just for the other. You see the other's photo once
// you have shared yours. Moments are kept in Our story.

import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Body, Button, Label, Note } from '../components';
import { applySettings, ensurePermission, loadSettings, ReminderSettings, remindersSupported } from '../reminders';
import { nowISO, todayISO } from '../store';
import { myId, useSharing } from '../sync/sync';
import { colors, fonts } from '../theme';
import { Memory, useMemories } from './data';
import { madeByMe, showTime } from './model';
import { momentMinute } from './moment-time';
import { photosSupported, pickPhotos, savePhoto, usePhoto } from './photos';
import { SwitchRow } from './ui';
import { hhmm } from './free-time';

function useMinuteClock(): Date {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** Today's moments: mine and my partner's. */
export function useTodaysMoments() {
  const api = useMemories();
  const sharing = useSharing();
  const today = todayISO();
  const todays = api.items.filter((m) => m.kind === 'moment' && m.date === today && m.postedAt);
  const mine = todays.find((m) => madeByMe(m, sharing.me));
  const theirs = todays.find((m) => !madeByMe(m, sharing.me));
  return { api, mine, theirs, today, sharing };
}

function Snap({ id, label }: { id: string; label: string }) {
  const { uri } = usePhoto(id);
  return uri ? (
    <Image source={{ uri }} resizeMode="cover" style={st.snap} accessibilityLabel={label} accessibilityIgnoresInvertColors />
  ) : (
    <View style={[st.snap, { backgroundColor: colors.panel }]} />
  );
}

function MomentPhotos({ m, who }: { m: Memory; who: string }) {
  const [back, front] = m.photos;
  return (
    <View style={{ flex: 1 }}>
      <View>
        {back ? <Snap id={back} label={`${who}’s photo`} /> : null}
        {front ? <View style={st.selfie}><Snap id={front} label={`${who}’s selfie`} /></View> : null}
      </View>
      <Text style={st.caption}>{who} · {showTime(new Date(m.postedAt!).toTimeString().slice(0, 5))}</Text>
      {m.note ? <Text style={st.note}>{m.note}</Text> : null}
    </View>
  );
}

/**
 * The moment card. `quiet` (on Today) shows nothing until the moment's time
 * has come, so the day's page stays calm.
 */
export function TodaysMoment({ quiet, open }: { quiet?: boolean; open?: () => void }) {
  const { api, mine, theirs, today, sharing } = useTodaysMoments();
  const now = useMinuteClock();
  const [busy, setBusy] = useState(false);
  const at = momentMinute(today);
  const due = now.getHours() * 60 + now.getMinutes() >= at;
  const partner = sharing.partnerName || 'your partner';
  const Partner = sharing.partnerName || 'Your partner';

  if (!photosSupported) {
    return quiet ? null : <Note>Today’s moment needs the camera, which works in the web app for now.</Note>;
  }
  if (quiet && !due && !theirs && !mine) return null;

  const take = async () => {
    setBusy(true);
    try {
      const [back] = await pickPhotos({ camera: 'environment' });
      if (!back) return;
      const photos = [await savePhoto(back)];
      api.add({ by: myId(), kind: 'moment', date: today, title: 'Today’s moment', photos, postedAt: nowISO() } as Omit<Memory, 'id' | 'updatedAt'>);
    } finally {
      setBusy(false);
    }
  };
  const addSelfie = async () => {
    if (!mine) return;
    setBusy(true);
    try {
      const [front] = await pickPhotos({ camera: 'user' });
      if (front) api.update(mine.id, { photos: [mine.photos[0], await savePhoto(front)] });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={st.card}>
      <Label>Today’s moment</Label>
      {!mine ? (
        <View>
          {due ? (
            <Body>It’s time: {showTime(hhmm(at))}. Take a photo of whatever is in front of you, right now, just for {partner}.</Body>
          ) : (
            <Body soft>Today’s moment comes at a surprise time. You can also take it now.</Body>
          )}
          {theirs ? <Note>{Partner} has shared theirs. Share yours to see it.</Note> : null}
          <View style={st.actions}><Button text={busy ? 'One moment…' : 'Take the photo'} onPress={take} disabled={busy} /></View>
        </View>
      ) : (
        <View>
          <View style={st.pair}>
            <MomentPhotos m={mine} who="You" />
            {theirs ? <MomentPhotos m={theirs} who={Partner} /> : (
              <View style={[st.waiting]}>
                <Text style={st.waitText}>{sharing.status === 'linked' ? `Waiting for ${partner}’s` : 'Link your phones to swap moments'}</Text>
              </View>
            )}
          </View>
          {mine.photos.length < 2 ? <Button quiet text="Add a selfie too" onPress={addSelfie} disabled={busy} /> : null}
          {open ? <Button quiet text="Earlier moments in Our story" onPress={open} /> : null}
        </View>
      )}
    </View>
  );
}

/** The phone-app nudge at the surprise time (phone builds only). */
export function MomentNudgeSetting() {
  const [s, setS] = useState<ReminderSettings | null>(null);
  useEffect(() => { loadSettings().then(setS); }, []);
  if (!remindersSupported) {
    return <Note>In the web app there is no nudge at the surprise time: you will see the moment when you open the app. The phone-store version can nudge you.</Note>;
  }
  if (!s) return null;
  return (
    <SwitchRow
      title="Nudge me at the surprise time"
      value={!!s.moment?.on}
      onChange={async (on) => {
        if (on && !(await ensurePermission())) return;
        const next = { ...s, moment: { on } };
        setS(next);
        await applySettings(next);
      }}
    />
  );
}

const st = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.rule, padding: 14, backgroundColor: colors.panel, marginVertical: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  pair: { flexDirection: 'row', gap: 10 },
  snap: { width: '100%', aspectRatio: 3 / 4, borderRadius: 6 },
  selfie: { position: 'absolute', top: 6, left: 6, width: '34%', borderWidth: 1, borderColor: colors.chrome, borderRadius: 6, overflow: 'hidden' },
  caption: { fontFamily: fonts.italic, fontSize: 14, color: colors.creamSoft, marginTop: 4 },
  note: { fontFamily: fonts.body, fontSize: 15, color: colors.cream },
  waiting: { flex: 1, aspectRatio: 3 / 4, borderRadius: 6, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.rule, alignItems: 'center', justifyContent: 'center', padding: 10 },
  waitText: { fontFamily: fonts.italic, fontSize: 15, color: colors.creamSoft, textAlign: 'center' },
});
