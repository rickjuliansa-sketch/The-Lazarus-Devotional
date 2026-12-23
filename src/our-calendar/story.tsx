// Together → Our story: the dates you logged (with photos), milestones and
// daily moments on one timeline, how long you have been together, and
// "Remember this?" when a memory's day comes round again.

import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { BackButton, Body, Button, Chip, ChipRow, Field, Label, Note, PageHead } from '../components';
import { Rule } from '../ornaments';
import { daysBetween, fmtISO, todayISO } from '../store';
import { byLine, myId, useSharing } from '../sync/sync';
import { colors, fonts } from '../theme';
import { Memory, MEMORY_KIND, MemoryKind, useCouple, useMemories } from './data';
import { memoryReminders } from './memories-due';
import { CalEvent, dayNo, isoFromDayNo, madeByMe, parseISO } from './model';
import { deletePhoto, photosSupported, pickPhotos, savePhoto, usePhoto } from './photos';
import { DateField, FieldLabel } from './ui';

export type LogStart = { ev: CalEvent; day: string };

type Mode = { name: 'list' } | { name: 'edit'; memory?: Memory; from?: LogStart; kind?: MemoryKind } | { name: 'view'; id: string };

export function OurStory({ exit, top, start }: { exit: () => void; top: () => void; start?: LogStart | null }) {
  const [mode, setMode] = useState<Mode>(start ? { name: 'edit', from: start, kind: 'date' } : { name: 'list' });
  const go = (m: Mode) => { setMode(m); top(); };
  const api = useMemories();

  if (mode.name === 'edit') return <MemoryEditor api={api} memory={mode.memory} from={mode.from} kind={mode.kind} done={(id) => go(id ? { name: 'view', id } : { name: 'list' })} />;
  if (mode.name === 'view') {
    const m = api.items.find((x) => x.id === mode.id);
    if (m) return <MemoryView memory={m} api={api} back={() => go({ name: 'list' })} edit={() => go({ name: 'edit', memory: m })} />;
  }
  return <StoryList api={api} exit={exit} go={go} />;
}

/* ------------------------------ Counter ----------------------------- */

const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];

/** The next round number: 100 days, 6 months, 1 year, 500 days… */
export function nextMilestone(since: string, today: string): { label: string; day: string } | null {
  const days = daysBetween(since, today);
  const options: { label: string; day: string }[] = [];
  for (const n of [100, 200, 365, 500, 1000, 1500, 2000, 2500, 3000, 5000, 10000]) {
    if (n !== 365) options.push({ label: `${n.toLocaleString('en-GB')} days together`, day: isoFromDayNo(dayNo(since) + n) });
  }
  const { y, m, d } = parseISO(since);
  for (let k = 1; k <= 60; k++) {
    const dt = new Date(Date.UTC(y + k, m - 1, d));
    options.push({ label: `${ORD[k] ?? `${k}th`} anniversary`.replace(/^./, (c) => c.toUpperCase()), day: dt.toISOString().slice(0, 10) });
  }
  const half = new Date(Date.UTC(y, m - 1 + 6, d)).toISOString().slice(0, 10);
  options.push({ label: 'Six months together', day: half });
  const future = options.filter((o) => daysBetween(today, o.day) >= 0).sort((a, b) => a.day.localeCompare(b.day));
  return days >= 0 ? future[0] ?? null : null;
}

function TogetherSince({ today }: { today: string }) {
  const { info, update } = useCouple();
  const [editing, setEditing] = useState(false);
  const since = info.togetherSince;
  if (!since || editing) {
    return (
      <View>
        <Label>Together since</Label>
        <Body soft>When did your story together begin? (Your first date, or the day you became a couple.)</Body>
        <DateField label="The day" value={since ?? today} onChange={(d) => { update({ togetherSince: d }); setEditing(false); }} today={today} />
        {editing ? <Button quiet text="Cancel" onPress={() => setEditing(false)} /> : null}
      </View>
    );
  }
  const days = daysBetween(since, today);
  const next = nextMilestone(since, today);
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={st.counter} accessibilityRole="header">{days.toLocaleString('en-GB')}</Text>
      <Text style={st.counterSub}>{days === 1 ? 'day' : 'days'} together · since {fmtISO(since)}</Text>
      {next ? <Note center>{next.label} {daysBetween(today, next.day) === 0 ? 'today!' : `on ${fmtISO(next.day)} (in ${daysBetween(today, next.day)} days)`}</Note> : null}
      <Button quiet text="Change the date" onPress={() => setEditing(true)} />
    </View>
  );
}

/* -------------------------------- List ------------------------------ */

function StoryList({ api, exit, go }: { api: ReturnType<typeof useMemories>; exit: () => void; go: (m: Mode) => void }) {
  const today = todayISO();
  const [filter, setFilter] = useState<MemoryKind | 'all'>('all');
  const due = memoryReminders(api.items, today);
  const list = api.sorted.filter((m) => filter === 'all' || m.kind === filter);
  let lastMonth = '';

  return (
    <View>
      <BackButton text="Together" onPress={exit} />
      <View style={{ marginTop: 10 }}><PageHead label="Together" title="Our story" sub="The dates, the firsts and the small moments, kept in one place." /></View>
      <Rule spacing={20} />
      <TogetherSince today={today} />

      {due.length ? (
        <View style={{ marginTop: 22 }}>
          <Label>Remember this?</Label>
          {due.map((d) => <MemoryRow key={d.memory.id} m={d.memory} lead={d.ago} onPress={() => go({ name: 'view', id: d.memory.id })} />)}
        </View>
      ) : null}

      <View style={st.actions}>
        <Button text="Log a date" onPress={() => go({ name: 'edit', kind: 'date' })} />
        <Button quiet text="Add a milestone" onPress={() => go({ name: 'edit', kind: 'milestone' })} />
      </View>

      <Rule mark="diamond" spacing={22} />
      <ChipRow>
        <Chip text="Everything" on={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip text="Dates" on={filter === 'date'} onPress={() => setFilter('date')} />
        <Chip text="Milestones" on={filter === 'milestone'} onPress={() => setFilter('milestone')} />
        <Chip text="Moments" on={filter === 'moment'} onPress={() => setFilter('moment')} />
      </ChipRow>
      {list.length ? (
        list.map((m) => {
          const month = m.date.slice(0, 7);
          const head = month !== lastMonth ? fmtISO(`${month}-01`).replace(/^1 /, '') : null;
          lastMonth = month;
          return (
            <View key={m.id}>
              {head ? <Text style={st.month}>{head}</Text> : null}
              <MemoryRow m={m} onPress={() => go({ name: 'view', id: m.id })} />
            </View>
          );
        })
      ) : (
        <Body soft italic>Nothing here yet. After a date, log it with a photo or two. A month later, six months later and every year, the app brings it back.</Body>
      )}
    </View>
  );
}

function Thumb({ id, size = 64 }: { id?: string; size?: number }) {
  const { uri } = usePhoto(id);
  if (!id) return null;
  return uri ? <Image source={{ uri }} style={{ width: size, height: size, borderRadius: 4, marginRight: 12 }} accessibilityIgnoresInvertColors /> : <View style={{ width: size, height: size, borderRadius: 4, marginRight: 12, backgroundColor: colors.panel }} />;
}

function MemoryRow({ m, lead, onPress }: { m: Memory; lead?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.row, pressed && { backgroundColor: colors.panel }]} accessibilityRole="button" accessibilityLabel={`${m.title}, ${fmtISO(m.date)}`}>
      <Thumb id={m.photos?.[0]} />
      <View style={{ flex: 1 }}>
        <Text style={st.rowTitle}>{m.title}</Text>
        <Text style={st.rowSub}>{[lead, MEMORY_KIND[m.kind], fmtISO(m.date), m.photos?.length ? `${m.photos.length} ${m.photos.length === 1 ? 'photo' : 'photos'}` : null].filter(Boolean).join(' · ')}</Text>
      </View>
    </Pressable>
  );
}

/* -------------------------------- View ------------------------------ */

export function PhotoView({ id, height = 320 }: { id: string; height?: number }) {
  const { uri, missing } = usePhoto(id);
  if (missing) return <Note>This photo hasn’t arrived on this phone yet.</Note>;
  if (!uri) return <View style={{ height, backgroundColor: colors.panel, marginVertical: 8 }} />;
  return <Image source={{ uri }} resizeMode="contain" style={{ width: '100%', height, marginVertical: 8, backgroundColor: colors.chrome }} accessibilityIgnoresInvertColors />;
}

function MemoryView({ memory, api, back, edit }: { memory: Memory; api: ReturnType<typeof useMemories>; back: () => void; edit: () => void }) {
  const sharing = useSharing();
  const [ask, setAsk] = useState(false);
  const who = byLine(memory.by, sharing);
  return (
    <View>
      <BackButton text="Our story" onPress={back} />
      <View style={{ marginTop: 10 }}><PageHead label={MEMORY_KIND[memory.kind]} title={memory.title} sub={fmtISO(memory.date)} /></View>
      <Rule spacing={18} />
      {memory.photos?.map((p) => <PhotoView key={p} id={p} />)}
      {memory.place ? <Body soft>{memory.place}</Body> : null}
      {memory.note ? <Body>{memory.note}</Body> : null}
      {who ? <Note>Added by {who}.</Note> : null}
      <View style={st.actions}>
        <Button text="Change" onPress={edit} />
        {ask ? (
          <>
            <Button quiet text="Delete it" onPress={() => { memory.photos?.forEach((p) => deletePhoto(p)); api.remove(memory.id); back(); }} />
            <Button quiet text="Keep" onPress={() => setAsk(false)} />
          </>
        ) : (
          <Button quiet text="Delete" onPress={() => setAsk(true)} />
        )}
      </View>
    </View>
  );
}

/* ------------------------------- Editor ----------------------------- */

function MemoryEditor({ api, memory, from, kind: startKind, done }: { api: ReturnType<typeof useMemories>; memory?: Memory; from?: LogStart; kind?: MemoryKind; done: (id?: string) => void }) {
  const today = todayISO();
  const [kind, setKind] = useState<MemoryKind>(memory?.kind ?? startKind ?? 'date');
  const [title, setTitle] = useState(memory?.title ?? from?.ev.title ?? '');
  const [date, setDate] = useState(memory?.date ?? from?.day ?? today);
  const [place, setPlace] = useState(memory?.place ?? from?.ev.place ?? '');
  const [note, setNote] = useState(memory?.note ?? '');
  const [photos, setPhotos] = useState<string[]>(memory?.photos ?? []);
  const [busy, setBusy] = useState(false);
  const [removed, setRemoved] = useState<string[]>([]);

  const addPhotos = async () => {
    setBusy(true);
    try {
      const picked = await pickPhotos({ multiple: true });
      const ids: string[] = [];
      for (const d of picked) ids.push(await savePhoto(d));
      setPhotos((p) => [...p, ...ids].slice(0, 8));
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const t = title.trim();
    if (!t) return;
    removed.forEach((p) => deletePhoto(p));
    const fields = { kind, title: t, date, place: place.trim() || undefined, note: note.trim() || undefined, photos };
    if (memory) {
      api.update(memory.id, fields);
      done(memory.id);
    } else {
      const rec = api.add({ ...fields, by: myId(), eventId: from?.ev.id } as Omit<Memory, 'id' | 'updatedAt'>);
      done(rec.id);
    }
  };

  return (
    <View>
      <BackButton text="Our story" onPress={() => done(memory?.id)} />
      <View style={{ marginTop: 10 }}><PageHead label="Our story" title={memory ? 'Change' : kind === 'date' ? 'Log a date' : kind === 'milestone' ? 'A milestone' : 'A moment'} /></View>
      <Rule spacing={18} />
      <ChipRow>
        <Chip text="Date" on={kind === 'date'} onPress={() => setKind('date')} />
        <Chip text="Milestone" on={kind === 'milestone'} onPress={() => setKind('milestone')} />
        <Chip text="Moment" on={kind === 'moment'} onPress={() => setKind('moment')} />
      </ChipRow>
      <Field value={title} onChange={setTitle} placeholder={kind === 'milestone' ? 'e.g. First time you met my family' : 'e.g. Walk by the river and soup after'} label="Title" autoFocus={!memory && !from} />
      <DateField label="When" value={date} onChange={setDate} today={today} />
      <Field value={place} onChange={setPlace} placeholder="Where (optional)" label="Where" />
      <Field value={note} onChange={setNote} placeholder="What do you want to remember? (optional)" multiline label="Note" />

      <FieldLabel>Photos</FieldLabel>
      {photos.map((p) => (
        <View key={p}>
          <PhotoView id={p} height={200} />
          <Button quiet text="Remove this photo" onPress={() => { setPhotos((xs) => xs.filter((x) => x !== p)); if (!memory?.photos?.includes(p)) deletePhoto(p); else setRemoved((r) => [...r, p]); }} />
        </View>
      ))}
      {photosSupported ? (
        <Button quiet text={busy ? 'Adding…' : photos.length ? 'Add more photos' : 'Add photos'} onPress={addPhotos} disabled={busy || photos.length >= 8} />
      ) : (
        <Note>Adding photos works in the web app for now.</Note>
      )}

      <View style={st.actions}>
        <Button text="Save" onPress={save} disabled={!title.trim() || busy} />
        <Button quiet text="Cancel" onPress={() => done(memory?.id)} />
      </View>
    </View>
  );
}

/** One line for the Together page. */
export function storySummary(memories: Memory[], since: string | undefined, today: string): string {
  if (since && daysBetween(since, today) >= 0) return `${daysBetween(since, today).toLocaleString('en-GB')} days together${memories.length ? ` · ${memories.length} memories` : ''}`;
  return memories.length ? `${memories.length} memories` : 'Log your dates with photos, and your firsts';
}

export { madeByMe };

const st = StyleSheet.create({
  counter: { fontFamily: fonts.display, fontSize: 56, lineHeight: 64, color: colors.goldBright },
  counterSub: { fontFamily: fonts.italic, fontSize: 17, color: colors.creamSoft },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 18 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 72, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.rule },
  rowTitle: { fontFamily: fonts.display, fontSize: 21, lineHeight: 26, color: colors.cream },
  rowSub: { fontFamily: fonts.italic, fontSize: 15, lineHeight: 20, color: colors.creamSoft, marginTop: 2 },
  month: { fontFamily: fonts.caps, fontSize: 12, letterSpacing: 2, color: colors.goldText, textTransform: 'uppercase', marginTop: 18, marginBottom: 4 },
});
