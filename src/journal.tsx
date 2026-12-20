// A private journal: short dated entries, newest first.

import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Body, Button, Field, Note, PageHead } from './components';
import { Rule } from './ornaments';
import { fmtISO, KEYS, StoredRecord, todayISO, useRecords } from './store';
import { colors, fonts } from './theme';

export type JournalEntry = StoredRecord & { date: string; text: string; createdAt: string };

export function useJournal() {
  return useRecords<JournalEntry>(KEYS.journal);
}

function Entry({ e, api }: { e: JournalEntry; api: ReturnType<typeof useJournal> }) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const [text, setText] = useState(e.text);
  return (
    <View style={st.entry}>
      <Text style={st.date}>{fmtISO(e.date)}</Text>
      {mode === 'edit' ? (
        <View>
          <Field value={text} onChange={setText} multiline label="Edit entry" />
          <View style={st.actions}>
            <Button text="Save" disabled={!text.trim()} onPress={() => { api.update(e.id, { text: text.trim() }); setMode('view'); }} />
            <Button quiet text="Cancel" onPress={() => { setText(e.text); setMode('view'); }} />
          </View>
        </View>
      ) : (
        <>
          <Text style={st.text}>{e.text}</Text>
          {mode === 'delete' ? (
            <View style={st.actions}>
              <Text style={st.ask}>Delete this entry?</Text>
              <Button quiet text="Keep" onPress={() => setMode('view')} />
              <Button quiet text="Delete" onPress={() => api.remove(e.id)} />
            </View>
          ) : (
            <View style={st.actions}>
              <Button quiet text="Edit" onPress={() => setMode('edit')} />
              <Button quiet text="Delete" onPress={() => setMode('delete')} />
            </View>
          )}
        </>
      )}
    </View>
  );
}

export function Journal() {
  const api = useJournal();
  const [draft, setDraft] = useState('');
  const entries = [...api.items].sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));

  const save = () => {
    const t = draft.trim();
    if (!t) return;
    api.add({ date: todayISO(), text: t, createdAt: new Date().toISOString() });
    setDraft('');
  };

  return (
    <View>
      <PageHead label="Together" title="Journal" sub="A few lines at the end of the day: what was given, what was hard, what to carry into prayer." />
      <Rule />
      <Text style={st.date}>{fmtISO(todayISO())}</Text>
      <Field value={draft} onChange={setDraft} placeholder="Write a few lines…" multiline label="New journal entry" />
      <Button text="Save the entry" onPress={save} disabled={!draft.trim()} />

      <View style={{ marginTop: 30 }}>
        {entries.length ? entries.map((e) => <Entry key={e.id} e={e} api={api} />) : <Body soft italic>Your entries will appear here, newest first.</Body>}
      </View>
      <Note>Private: kept on this device only.</Note>
    </View>
  );
}

const st = StyleSheet.create({
  entry: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.rule },
  date: { fontFamily: fonts.caps, fontSize: 12, letterSpacing: 1.6, color: colors.goldText, marginBottom: 6 },
  text: { fontFamily: fonts.body, fontSize: 18, lineHeight: 27, color: colors.cream },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4, marginTop: 4 },
  ask: { fontFamily: fonts.italic, fontSize: 16, color: colors.creamSoft, marginRight: 6 },
});
