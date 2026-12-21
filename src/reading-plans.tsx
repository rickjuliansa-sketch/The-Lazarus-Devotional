// Reading together: plans to read a book of the Bible at a steady pace,
// ticking off chapters as they are read. Only the book names and chapter counts
// are needed (src/bible-books.ts); the Bible text is not shown here.

import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BIBLE_BOOKS, BibleBook, bookByName, bookLabel } from './bible-books';
import { BackButton, Body, Button, Chip, ChipRow, Label, ListRow, Note, PageHead, Progress, Reveal } from './components';
import { Rule } from './ornaments';
import { daysBetween, fmtISO, KEYS, shiftISO, StoredRecord, todayISO, useRecords } from './store';
import { colors, fonts } from './theme';
import { myId } from './sync/sync';

export type ReadingPlan = StoredRecord & {
  book: string;
  pace: { chapters: number; days: number }; // e.g. 1 chapter every 7 days
  startedOn: string; // "YYYY-MM-DD"
  read: Record<string, string>; // chapter number → date read
  by: string; // who started it: this phone's sharing id, or "me" before sharing
};

export function useReadingPlans() {
  return useRecords<ReadingPlan>(KEYS.readingPlans);
}

export function paceText({ chapters, days }: ReadingPlan['pace']): string {
  const c = chapters === 1 ? 'a chapter' : `${chapters} chapters`;
  if (days === 1) return `${c} a day`;
  if (days === 7) return `${c} a week`;
  return `${c} every ${days} days`;
}

function stats(plan: ReadingPlan, book: BibleBook) {
  const done = Object.keys(plan.read).length;
  let next: number | null = null;
  for (let c = 1; c <= book.chapters; c++) {
    if (!plan.read[c]) {
      next = c;
      break;
    }
  }
  const steps = Math.ceil(book.chapters / plan.pace.chapters);
  const finish = shiftISO(plan.startedOn, (steps - 1) * plan.pace.days);
  return { done, next, total: book.chapters, finish };
}

/* ------------------------------ Create ------------------------------ */

function NewPlan({ onCreate, onCancel }: { onCreate: (book: string, pace: ReadingPlan['pace']) => void; onCancel: () => void }) {
  const [testament, setTestament] = useState<'NT' | 'OT'>('NT');
  const [book, setBook] = useState<string | null>(null);
  const [kind, setKind] = useState<'day' | 'week' | 'custom'>('day');
  const [chapters, setChapters] = useState(1);
  const [days, setDays] = useState(3);
  const pace = kind === 'day' ? { chapters: 1, days: 1 } : kind === 'week' ? { chapters: 1, days: 7 } : { chapters, days };

  return (
    <View>
      <Label>Choose a book</Label>
      <ChipRow>
        <Chip text="New Testament" on={testament === 'NT'} onPress={() => { setTestament('NT'); setBook(null); }} />
        <Chip text="Old Testament" on={testament === 'OT'} onPress={() => { setTestament('OT'); setBook(null); }} />
      </ChipRow>
      <View style={st.books}>
        {BIBLE_BOOKS.filter((b) => b.testament === testament).map((b) => (
          <Chip key={b.name} text={b.name} on={book === b.name} onPress={() => setBook(b.name)} />
        ))}
      </View>
      {book ? <Note>{bookLabel(bookByName(book)!)} · {bookByName(book)!.chapters} {bookByName(book)!.chapters === 1 ? 'chapter' : 'chapters'}</Note> : null}

      <View style={{ marginTop: 22 }}>
        <Label>Pace</Label>
        <ChipRow>
          <Chip text="A chapter a day" on={kind === 'day'} onPress={() => setKind('day')} />
          <Chip text="A chapter a week" on={kind === 'week'} onPress={() => setKind('week')} />
          <Chip text="Custom" on={kind === 'custom'} onPress={() => setKind('custom')} />
        </ChipRow>
        {kind === 'custom' ? (
          <View>
            <Stepper label="Chapters" value={chapters} min={1} max={20} onChange={setChapters} />
            <Stepper label="Every … days" value={days} min={1} max={31} onChange={setDays} />
            <Note>{paceText(pace)}</Note>
          </View>
        ) : null}
      </View>

      <View style={[st.actions, { marginTop: 18 }]}>
        <Button text="Begin" disabled={!book} onPress={() => book && onCreate(book, pace)} />
        <Button quiet text="Cancel" onPress={onCancel} />
      </View>
    </View>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <View style={st.stepper}>
      <Text style={st.stepLabel}>{label}</Text>
      <Pressable onPress={() => onChange(Math.max(min, value - 1))} accessibilityRole="button" accessibilityLabel={`Fewer ${label}`} style={st.stepBtn}>
        <Text style={st.stepSign}>–</Text>
      </Pressable>
      <Text style={st.stepValue} accessibilityLabel={`${label}: ${value}`}>{value}</Text>
      <Pressable onPress={() => onChange(Math.min(max, value + 1))} accessibilityRole="button" accessibilityLabel={`More ${label}`} style={st.stepBtn}>
        <Text style={st.stepSign}>+</Text>
      </Pressable>
    </View>
  );
}

/* ------------------------------ Detail ------------------------------ */

function PlanDetail({ plan, api, back }: { plan: ReadingPlan; api: ReturnType<typeof useReadingPlans>; back: () => void }) {
  const book = bookByName(plan.book);
  const [confirm, setConfirm] = useState(false);
  if (!book) return null;
  const { done, next, total, finish } = stats(plan, book);
  const toggle = (c: number) => {
    const read = { ...plan.read };
    if (read[c]) delete read[c];
    else read[c] = todayISO();
    api.update(plan.id, { read });
  };
  const readList = Object.entries(plan.read).map(([c, d]) => [Number(c), d] as const).sort((a, b) => a[0] - b[0]);
  const behind = daysBetween(plan.startedOn, todayISO());

  return (
    <View>
      <BackButton text="Reading together" onPress={back} />
      <View style={{ alignItems: 'center', marginTop: 8 }}>
        <Label center>Reading together</Label>
        <Text style={st.title} accessibilityRole="header">{bookLabel(book)}</Text>
        <Text style={st.meta}>{paceText(plan.pace)} · begun {fmtISO(plan.startedOn)}</Text>
      </View>
      <Rule />

      <Progress value={done / total} />
      <Text style={st.meta}>{done} of {total} chapters read</Text>

      {next ? (
        <View style={st.next}>
          <Label center>Next up</Label>
          <Text style={st.nextCh}>{book.name} {next}</Text>
          <Button text={`Mark chapter ${next} as read`} onPress={() => toggle(next)} />
          {behind >= 0 ? <Text style={[st.meta, { marginTop: 10 }]}>At this pace, the book is finished around {fmtISO(finish)}.</Text> : null}
        </View>
      ) : (
        <View style={st.next}>
          <Text style={st.nextCh}>The book is finished.</Text>
          <Body center soft italic>Glory to God for all things.</Body>
        </View>
      )}

      <View style={{ marginTop: 26 }}>
        <Label>Chapters</Label>
        <Note>Tap a chapter to mark it read, or tap again to undo.</Note>
        <View style={st.grid}>
          {Array.from({ length: total }, (_, i) => i + 1).map((c) => {
            const on = !!plan.read[c];
            return (
              <Pressable
                key={c}
                onPress={() => toggle(c)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`Chapter ${c}${on ? `, read ${fmtISO(plan.read[c])}` : ''}`}
                style={[st.cell, on && st.cellOn, c === next && st.cellNext]}
              >
                <Text style={[st.cellText, on && { color: colors.goldBright }]}>{c}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {readList.length ? (
        <View style={{ marginTop: 18 }}>
          <Reveal closed={`Chapters read (${readList.length})`} open="Close">
            {readList.map(([c, d]) => (
              <View key={c} style={st.readRow}>
                <Text style={st.readCh}>Chapter {c}</Text>
                <Text style={st.readDate}>{fmtISO(d)}</Text>
              </View>
            ))}
          </Reveal>
        </View>
      ) : null}

      <Rule mark="diamond" />
      {confirm ? (
        <View style={st.actions}>
          <Text style={st.meta}>Remove this plan?</Text>
          <Button quiet text="Keep" onPress={() => setConfirm(false)} />
          <Button quiet text="Remove" onPress={() => { api.remove(plan.id); back(); }} />
        </View>
      ) : (
        <Button quiet text="Remove this plan" onPress={() => setConfirm(true)} />
      )}
    </View>
  );
}

/* ------------------------------- Page ------------------------------- */

export function ReadingTogether({ top, exit }: { top: () => void; exit: () => void }) {
  const api = useReadingPlans();
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const plan = api.items.find((p) => p.id === openId);

  if (plan) return <PlanDetail plan={plan} api={api} back={() => { setOpenId(null); top(); }} />;

  return (
    <View>
      <BackButton text="Together" onPress={exit} />
      <View style={{ marginTop: 10 }} />
      <PageHead label="Together" title="Reading together" sub="A book of Scripture, read side by side at a gentle pace." />
      <Rule />
      {creating ? (
        <NewPlan
          onCancel={() => setCreating(false)}
          onCreate={(book, pace) => {
            const p = api.add({ book, pace, startedOn: todayISO(), read: {}, by: myId() });
            setCreating(false);
            setOpenId(p.id);
            top();
          }}
        />
      ) : (
        <>
          {api.items.length ? (
            api.items.map((p, i) => {
              const b = bookByName(p.book);
              if (!b) return null;
              const { done, next, total } = stats(p, b);
              return (
                <View key={p.id}>
                  <ListRow first={i === 0} title={b.name} sub={`${next ? `Next up: chapter ${next}` : 'Finished'} · ${done} of ${total} · ${paceText(p.pace)}`} onPress={() => { setOpenId(p.id); top(); }} />
                  <Progress value={done / total} />
                </View>
              );
            })
          ) : (
            <Body soft italic>No reading plan yet. Choose a book and a pace to begin.</Body>
          )}
          <View style={{ marginTop: 22 }}>
            <Button text="+  Start a reading plan" onPress={() => setCreating(true)} />
          </View>
        </>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  books: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  stepLabel: { flex: 1, fontFamily: fonts.body, fontSize: 18, color: colors.cream },
  stepBtn: { width: 44, height: 44, borderWidth: 1, borderColor: colors.gold, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  stepSign: { fontFamily: fonts.body, fontSize: 22, color: colors.goldBright, marginTop: -2 },
  stepValue: { width: 48, textAlign: 'center', fontFamily: fonts.display, fontSize: 24, color: colors.goldBright },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, color: colors.goldBright, textAlign: 'center' },
  meta: { fontFamily: fonts.italic, fontSize: 16, color: colors.creamSoft, textAlign: 'center' },
  next: { alignItems: 'center', marginTop: 24 },
  nextCh: { fontFamily: fonts.display, fontSize: 30, color: colors.goldBright, marginBottom: 12, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  cell: { width: 44, height: 44, borderWidth: 1, borderColor: colors.rule, alignItems: 'center', justifyContent: 'center' },
  cellOn: { backgroundColor: colors.goldLeaf, borderColor: colors.gold },
  cellNext: { borderColor: colors.ember },
  cellText: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.cream },
  readRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.rule },
  readCh: { fontFamily: fonts.body, fontSize: 17, color: colors.cream },
  readDate: { fontFamily: fonts.italic, fontSize: 16, color: colors.creamSoft },
});
