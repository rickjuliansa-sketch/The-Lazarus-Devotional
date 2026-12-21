// The prayer bulletin: requests we are praying for, and how they were answered.

import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Button, Field, Label, Note, PageHead, Reveal } from './components';
import { Rule } from './ornaments';
import { fmtISO, KEYS, shiftISO, StoredRecord, todayISO, useRecords } from './store';
import { colors, fonts } from './theme';
import { byLine, myId, useSharing } from './sync/sync';

export type PrayerRequest = StoredRecord & {
  text: string;
  forWhom?: string;
  addedOn: string; // "YYYY-MM-DD"
  by: string; // who added it: this phone's sharing id, or "me" before sharing
  status: 'praying' | 'answered' | 'archived';
  answeredOn?: string;
  answeredNote?: string;
};

export function usePrayerRequests() {
  return useRecords<PrayerRequest>(KEYS.prayerRequests);
}

function Editor({ initial, onSave, onCancel, saveText }: { initial?: PrayerRequest; onSave: (text: string, forWhom: string) => void; onCancel: () => void; saveText: string }) {
  const [text, setText] = useState(initial?.text ?? '');
  const [forWhom, setForWhom] = useState(initial?.forWhom ?? '');
  return (
    <View style={st.editor}>
      <Field value={text} onChange={setText} placeholder="What shall we pray for?" multiline label="Prayer request" autoFocus={!initial} />
      <Field value={forWhom} onChange={setForWhom} placeholder="For whom (optional)" label="For whom" />
      <View style={st.actions}>
        <Button text={saveText} onPress={() => onSave(text.trim(), forWhom.trim())} disabled={!text.trim()} />
        <Button quiet text="Cancel" onPress={onCancel} />
      </View>
    </View>
  );
}

function AnswerForm({ onSave, onCancel }: { onSave: (note: string, on: string) => void; onCancel: () => void }) {
  const [note, setNote] = useState('');
  const [on, setOn] = useState(todayISO());
  return (
    <View style={st.editor}>
      <Label color={colors.goldText}>Answered</Label>
      <Field value={note} onChange={setNote} placeholder="How was it answered? (optional)" multiline label="How it was answered" />
      <View style={st.dateRow}>
        <Pressable onPress={() => setOn(shiftISO(on, -1))} accessibilityRole="button" accessibilityLabel="A day earlier" style={st.step}>
          <Text style={st.stepText}>‹</Text>
        </Pressable>
        <Text style={st.dateText}>{fmtISO(on)}</Text>
        <Pressable onPress={() => setOn(shiftISO(on, 1))} disabled={on >= todayISO()} accessibilityRole="button" accessibilityLabel="A day later" style={[st.step, on >= todayISO() && { opacity: 0.3 }]}>
          <Text style={st.stepText}>›</Text>
        </Pressable>
      </View>
      <View style={st.actions}>
        <Button text="Glory to God" label="Mark as answered" onPress={() => onSave(note.trim(), on)} />
        <Button quiet text="Cancel" onPress={onCancel} />
      </View>
    </View>
  );
}

function RequestCard({ r, api }: { r: PrayerRequest; api: ReturnType<typeof usePrayerRequests> }) {
  const [mode, setMode] = useState<'view' | 'menu' | 'edit' | 'answer'>('view');
  const who = byLine(r.by, useSharing());
  if (mode === 'edit') {
    return (
      <Editor
        initial={r}
        saveText="Save"
        onCancel={() => setMode('view')}
        onSave={(text, forWhom) => { api.update(r.id, { text, forWhom: forWhom || undefined }); setMode('view'); }}
      />
    );
  }
  return (
    <View style={st.card}>
      <Pressable
        onPress={() => setMode(mode === 'view' ? 'menu' : 'view')}
        accessibilityRole="button"
        accessibilityState={{ expanded: mode !== 'view' }}
        accessibilityHint="Shows the choices for this request"
        style={({ pressed }) => [pressed && { opacity: 0.7 }]}
      >
        {r.forWhom ? <Text style={st.forWhom}>For {r.forWhom}</Text> : null}
        <Text style={st.text}>{r.text}</Text>
        <Text style={st.meta}>
          Added {fmtISO(r.addedOn)}{who ? ` by ${who}` : ''}
          {r.status === 'answered' && r.answeredOn ? `  ·  answered ${fmtISO(r.answeredOn)}` : ''}
        </Text>
        {r.status === 'answered' && r.answeredNote ? <Text style={st.answer}>{r.answeredNote}</Text> : null}
      </Pressable>
      {mode === 'menu' ? (
        <View style={st.actions}>
          {r.status === 'praying' ? <Button quiet text="Answered" onPress={() => setMode('answer')} /> : null}
          {r.status !== 'praying' ? <Button quiet text="Pray again" onPress={() => { api.update(r.id, { status: 'praying' }); setMode('view'); }} /> : null}
          {r.status !== 'archived' ? <Button quiet text="Edit" onPress={() => setMode('edit')} /> : null}
          {r.status !== 'archived' ? <Button quiet text="Archive" onPress={() => { api.update(r.id, { status: 'archived' }); setMode('view'); }} /> : null}
          {r.status === 'archived' ? <Button quiet text="Delete" onPress={() => api.remove(r.id)} /> : null}
        </View>
      ) : null}
      {mode === 'answer' ? (
        <AnswerForm
          onCancel={() => setMode('view')}
          onSave={(note, on) => { api.update(r.id, { status: 'answered', answeredOn: on, answeredNote: note || undefined }); setMode('view'); }}
        />
      ) : null}
    </View>
  );
}

export function PrayerBulletin() {
  const api = usePrayerRequests();
  const sharing = useSharing();
  const [adding, setAdding] = useState(false);
  const praying = api.items.filter((r) => r.status === 'praying');
  const answered = api.items.filter((r) => r.status === 'answered').sort((a, b) => (b.answeredOn ?? '').localeCompare(a.answeredOn ?? ''));
  const archived = api.items.filter((r) => r.status === 'archived');

  return (
    <View>
      <PageHead label="Together" title="Prayer bulletin" sub="“Pray for one another.” (James 5:16)" />
      <Rule />

      {adding ? (
        <Editor
          saveText="Add"
          onCancel={() => setAdding(false)}
          onSave={(text, forWhom) => {
            api.add({ text, forWhom: forWhom || undefined, addedOn: todayISO(), by: myId(), status: 'praying' });
            setAdding(false);
          }}
        />
      ) : (
        <Button text="+  Add a prayer request" onPress={() => setAdding(true)} />
      )}

      <View style={{ marginTop: 28 }}>
        <Label>Praying for</Label>
        {praying.length ? praying.map((r) => <RequestCard key={r.id} r={r} api={api} />) : <Body soft italic>Nothing here yet. Add the first request above.</Body>}
      </View>

      <View style={{ marginTop: 28 }}>
        <Label color={colors.goldText}>Answered</Label>
        {answered.length ? answered.map((r) => <RequestCard key={r.id} r={r} api={api} />) : <Body soft italic>When a prayer is answered, mark it here and give thanks.</Body>}
      </View>

      {archived.length ? (
        <View style={{ marginTop: 22 }}>
          <Reveal closed={`Archived (${archived.length})`} open="Close the archive">
            {archived.map((r) => <RequestCard key={r.id} r={r} api={api} />)}
          </Reveal>
        </View>
      ) : null}
      <Note>Tap a request to mark it answered, edit it or archive it. {sharing.status === 'linked' ? `Shared with ${sharing.partnerName || 'your partner'}.` : 'Kept on this device only.'}</Note>
    </View>
  );
}

/** Short summary line for the Together page. */
export function bulletinSummary(items: PrayerRequest[]): string {
  const p = items.filter((r) => r.status === 'praying').length;
  const a = items.filter((r) => r.status === 'answered').length;
  if (!p && !a) return 'Our prayer requests, and how God answered them';
  return `${p} praying for · ${a} answered`;
}


const st = StyleSheet.create({
  editor: { marginTop: 6, marginBottom: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4 },
  card: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.rule },
  forWhom: { fontFamily: fonts.caps, fontSize: 12, letterSpacing: 1.4, color: colors.goldText, marginBottom: 4 },
  text: { fontFamily: fonts.body, fontSize: 18, lineHeight: 27, color: colors.cream },
  meta: { fontFamily: fonts.italic, fontSize: 15, color: colors.creamSoft, marginTop: 4 },
  answer: { fontFamily: fonts.italic, fontSize: 17, lineHeight: 25, color: colors.goldBright, marginTop: 8, paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: colors.gold },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  step: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontFamily: fonts.body, fontSize: 30, color: colors.ember, marginTop: -4 },
  dateText: { fontFamily: fonts.body, fontSize: 18, color: colors.cream, minWidth: 170, textAlign: 'center' },
});
