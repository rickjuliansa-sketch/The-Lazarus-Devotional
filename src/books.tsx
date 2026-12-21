// A shared book list: books to read, being read and read, each with dated
// notes, plus a shelf of recommendations to add from. Shared with a linked
// partner's phone (src/sync/sync.ts), otherwise kept on this device.

import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BackButton, Body, Button, Chip, ChipRow, Field, Label, ListRow, Note, PageHead } from './components';
import { RECOMMENDED } from './book-list';
import { Rule } from './ornaments';
import { fmtISO, KEYS, newId, StoredRecord, todayISO, useRecords } from './store';
import { colors, fonts } from './theme';
import { useSharing } from './sync/sync';

export type BookStatus = 'want' | 'reading' | 'read';
export type BookNote = { id: string; date: string; text: string };
export type Book = StoredRecord & { title: string; author: string; status: BookStatus; notes: BookNote[]; recId?: string; finishedOn?: string };

const STATUS_LABEL: Record<BookStatus, string> = { reading: 'Reading now', want: 'To read', read: 'Read' };
const ORDER: BookStatus[] = ['reading', 'want', 'read'];

export function useBooks() {
  return useRecords<Book>(KEYS.books);
}

export function booksSummary(books: Book[]): string {
  if (!books.length) return 'Recommended books, and notes on what you read';
  const reading = books.filter((b) => b.status === 'reading');
  if (reading.length) return `Reading ${reading[0].title}${reading.length > 1 ? ` and ${reading.length - 1} more` : ''}`;
  const read = books.filter((b) => b.status === 'read').length;
  return `${books.length} on your list · ${read} read`;
}

function BookDetail({ book, api, close }: { book: Book; api: ReturnType<typeof useBooks>; close: () => void }) {
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState(false);
  const setStatus = (status: BookStatus) => api.update(book.id, { status, finishedOn: status === 'read' ? book.finishedOn ?? todayISO() : undefined });
  const addNote = () => {
    const t = note.trim();
    if (!t) return;
    api.update(book.id, { notes: [{ id: newId(), date: todayISO(), text: t }, ...(book.notes ?? [])] });
    setNote('');
  };
  return (
    <View>
      <BackButton text="Books" onPress={close} />
      <View style={{ marginTop: 10 }}>
        <PageHead label="Books" title={book.title} sub={book.author || undefined} />
      </View>
      <Rule />
      <ChipRow>
        {ORDER.map((s) => <Chip key={s} text={STATUS_LABEL[s]} on={book.status === s} onPress={() => setStatus(s)} />)}
      </ChipRow>
      {book.status === 'read' && book.finishedOn ? <Note>Finished on {fmtISO(book.finishedOn)}.</Note> : null}

      <View style={{ marginTop: 24 }}>
        <Label>Notes</Label>
        <Field value={note} onChange={setNote} placeholder="A thought, a quote, a question to talk about…" multiline label="New note on this book" />
        <Button text="Add the note" onPress={addNote} disabled={!note.trim()} />
        <View style={{ marginTop: 18 }}>
          {(book.notes ?? []).length ? (
            book.notes.map((n) => (
              <View key={n.id} style={st.note}>
                <Text style={st.date}>{fmtISO(n.date)}</Text>
                <Text style={st.text}>{n.text}</Text>
                <View style={{ flexDirection: 'row' }}>
                  <Button quiet text="Delete note" onPress={() => api.update(book.id, { notes: book.notes.filter((x) => x.id !== n.id) })} />
                </View>
              </View>
            ))
          ) : (
            <Body soft italic>No notes yet. What struck you? What would you like to talk about together?</Body>
          )}
        </View>
      </View>

      <View style={{ marginTop: 30, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
        {confirm ? (
          <>
            <Text style={st.ask}>Remove this book and its notes?</Text>
            <Button quiet text="Keep" onPress={() => setConfirm(false)} />
            <Button quiet text="Remove" onPress={() => { api.remove(book.id); close(); }} />
          </>
        ) : (
          <Button quiet text="Remove from the list" onPress={() => setConfirm(true)} />
        )}
      </View>
    </View>
  );
}

export function Books({ exit, top }: { exit: () => void; top: () => void }) {
  const api = useBooks();
  const sharing = useSharing();
  const [tab, setTab] = useState<'ours' | 'recommended'>(api.items.length ? 'ours' : 'recommended');
  const [openId, setOpenId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');

  const open = api.items.find((b) => b.id === openId);
  if (open) return <BookDetail book={open} api={api} close={() => { setOpenId(null); top(); }} />;

  const onList = new Set(api.items.map((b) => b.recId).filter(Boolean));
  const addOwn = () => {
    if (!title.trim()) return;
    api.add({ title: title.trim(), author: author.trim(), status: 'want', notes: [] });
    setTitle('');
    setAuthor('');
  };

  return (
    <View>
      <BackButton text="Together" onPress={exit} />
      <View style={{ marginTop: 10 }}>
        <PageHead label="Together" title="Books" sub="What you are reading, what you have read and what you thought, and a shelf of books worth reading next." />
      </View>
      <Rule />
      <ChipRow>
        <Chip text="Our books" on={tab === 'ours'} onPress={() => setTab('ours')} />
        <Chip text="Recommended" on={tab === 'recommended'} onPress={() => setTab('recommended')} />
      </ChipRow>

      {tab === 'ours' ? (
        <View>
          {ORDER.map((s) => {
            const list = api.items.filter((b) => b.status === s);
            if (!list.length) return null;
            return (
              <View key={s} style={{ marginTop: 22 }}>
                <Label>{STATUS_LABEL[s]}</Label>
                {list.map((b, i) => (
                  <ListRow
                    key={b.id}
                    first={i === 0}
                    title={b.title}
                    sub={[b.author, b.notes?.length ? `${b.notes.length} ${b.notes.length === 1 ? 'note' : 'notes'}` : ''].filter(Boolean).join(' · ') || undefined}
                    onPress={() => { setOpenId(b.id); top(); }}
                  />
                ))}
              </View>
            );
          })}
          {!api.items.length ? <View style={{ marginTop: 22 }}><Body soft italic>Nothing here yet. Add a book you are reading or have read, or choose one from the recommended shelf.</Body></View> : null}

          <View style={{ marginTop: 28 }}>
            <Label>Add a book</Label>
            <Field value={title} onChange={setTitle} placeholder="Title" label="Book title" />
            <Field value={author} onChange={setAuthor} placeholder="Author (optional)" label="Author" />
            <Button text="Add to our books" onPress={addOwn} disabled={!title.trim()} />
          </View>
        </View>
      ) : (
        <View>
          {RECOMMENDED.map((shelf) => (
            <View key={shelf.name} style={{ marginTop: 24 }}>
              <Label>{shelf.name}</Label>
              {shelf.books.map((b) => (
                <View key={b.id} style={st.rec}>
                  <Text style={st.recTitle}>{b.title}</Text>
                  <Text style={st.recBy}>{b.author} · {b.year}</Text>
                  <Text style={st.text}>{b.why}</Text>
                  <View style={{ flexDirection: 'row' }}>
                    {onList.has(b.id) ? (
                      <Text style={st.added}>On your list</Text>
                    ) : (
                      <Button quiet text="Add to our books" onPress={() => api.add({ title: b.title, author: b.author, status: 'want', notes: [], recId: b.id })} />
                    )}
                  </View>
                </View>
              ))}
            </View>
          ))}
          <Note>Recommendations from across the churches: Orthodox, evangelical, Anglican and the early Fathers.</Note>
        </View>
      )}
      <Note>{sharing.status === 'linked' ? `Shared with ${sharing.partnerName || 'your partner'}.` : 'Kept on this device.'}</Note>
    </View>
  );
}

const st = StyleSheet.create({
  note: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.rule },
  date: { fontFamily: fonts.caps, fontSize: 12, letterSpacing: 1.6, color: colors.goldText, marginBottom: 6 },
  text: { fontFamily: fonts.body, fontSize: 17, lineHeight: 25, color: colors.cream },
  ask: { fontFamily: fonts.italic, fontSize: 16, color: colors.creamSoft, marginRight: 6 },
  rec: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.rule },
  recTitle: { fontFamily: fonts.display, fontSize: 21, color: colors.goldBright },
  recBy: { fontFamily: fonts.italic, fontSize: 15, color: colors.creamSoft, marginBottom: 6 },
  added: { fontFamily: fonts.italic, fontSize: 16, color: colors.goldText, paddingVertical: 12 },
});
