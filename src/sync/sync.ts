// Sharing Together between two phones.
//
// How it works, in short:
// - Each phone signs in to Firebase anonymously (no account, no email).
// - One phone makes a private "space" and a short invite code. The other phone
//   enters the code and joins. A space holds at most two people, and only its
//   members can read or write it (see firestore.rules).
// - Every record in the shared lists (SHARED_KEYS in src/store.ts) is one
//   document in the space. A change on either phone is sent at once; the other
//   phone hears about it within seconds. When both changed the same record, the
//   later change wins. Deleting leaves a small marker so the delete reaches the
//   other phone too.
// - The app keeps its own copy on the phone as before, so it opens offline;
//   offline changes are sent when the phone is back online.

import { useSyncExternalStore } from 'react';
import { FirebaseApp, initializeApp } from 'firebase/app';
import { Auth, signInAnonymously } from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  Firestore,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import { applyRemote, KEYS, load, nowISO, onLocalWrite, SHARED_KEYS, StoredRecord, write } from '../store';
import { makeAuth } from './auth';
import { FIREBASE_CONFIG } from './config';
import { makeDb } from './db';

/* ------------------------------ State ------------------------------- */

export type SharingStatus =
  | 'off' // not set up in this build (no Firebase settings yet)
  | 'starting'
  | 'unlinked' // not sharing
  | 'waiting' // space made, partner has not joined yet
  | 'linked' // both phones share the space
  | 'error';

export type Sharing = {
  status: SharingStatus;
  myName: string;
  partnerName: string | null;
  /** This phone's sign-in id, used as `by` on new records. */
  me: string | null;
  /** Names of everyone in the space, by sign-in id. */
  names: Record<string, string>;
  invite: { code: string; expires: number } | null;
  /** True while the last news from the server is fresh. */
  online: boolean;
  /** True while changes made here have not reached the server yet. */
  sending: boolean;
  busy: boolean;
  problem: string | null;
};

/** What this phone remembers about sharing (kept on the device, never shared). */
type Saved = { space: string | null; name: string; invite: { code: string; expires: number } | null; me?: string };

let state: Sharing = {
  status: FIREBASE_CONFIG ? 'starting' : 'off',
  myName: '',
  partnerName: null,
  me: null,
  names: {},
  invite: null,
  online: false,
  sending: false,
  busy: false,
  problem: null,
};
const subscribers = new Set<() => void>();

function setState(patch: Partial<Sharing>) {
  state = { ...state, ...patch };
  subscribers.forEach((f) => f());
}

export function useSharing(): Sharing {
  return useSyncExternalStore(
    (f) => {
      subscribers.add(f);
      return () => subscribers.delete(f);
    },
    () => state,
    () => state,
  );
}

/** Who wrote a record, in words: "you", the partner's name, or nothing. */
export function byLine(by: string | undefined, s: Sharing): string | null {
  if (s.status !== 'linked' || !by || by === 'me') return null;
  if (by === s.me) return 'you';
  return s.names[by] || s.partnerName || 'your partner';
}

/** The `by` to put on a new record. */
export function myId(): string {
  return state.me ?? 'me';
}

/* ----------------------------- Firebase ----------------------------- */

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let saved: Saved = { space: null, name: '', invite: null };
let space: string | null = null;
let stopSpace: Unsubscribe | null = null;
let stopRecords: Unsubscribe | null = null;
let started = false;

const INVITE_HOURS = 24;
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
const RECORDS = 'records';

function firebase() {
  if (!FIREBASE_CONFIG) throw new Error('Sharing is not set up yet.');
  if (!app) {
    app = initializeApp(FIREBASE_CONFIG);
    auth = makeAuth(app);
    db = makeDb(app);
  }
  return { auth: auth!, db: db! };
}

async function signIn(): Promise<string> {
  const { auth } = firebase();
  await auth.authStateReady();
  if (!auth.currentUser) await signInAnonymously(auth);
  const uid = auth.currentUser!.uid;
  if (state.me !== uid) setState({ me: uid });
  if (saved.me !== uid) remember({ me: uid }).catch(() => {});
  return uid;
}

async function remember(patch: Partial<Saved>) {
  saved = { ...saved, ...patch };
  await write(KEYS.sharing, saved);
}

/** Called once when the app opens. Does nothing until Firebase is set up. */
export async function startSync(): Promise<void> {
  if (started || !FIREBASE_CONFIG) return;
  started = true;
  saved = { ...saved, ...(await load<Saved>(KEYS.sharing, saved)) };
  const invite = saved.invite && saved.invite.expires > Date.now() ? saved.invite : null;
  setState({ myName: saved.name, invite, me: saved.me ?? null });
  onLocalWrite(sendLocalChange);
  if (!saved.space) {
    setState({ status: 'unlinked' });
    return;
  }
  try {
    await signIn();
    attach(saved.space);
  } catch (e) {
    setState({ status: 'error', problem: describe(e) });
  }
}

function attach(id: string) {
  detach();
  const { db } = firebase();
  space = id;
  stopSpace = onSnapshot(
    doc(db, 'spaces', id),
    (snap) => {
      const data = snap.data() as { members?: string[]; names?: Record<string, string> } | undefined;
      const members = data?.members ?? [];
      if (!snap.exists() || (state.me && !members.includes(state.me))) {
        if (!snap.metadata.fromCache) lostSpace();
        return;
      }
      const names = data?.names ?? {};
      const partner = members.find((m) => m !== state.me);
      const linked = members.length >= 2;
      setState({ status: linked ? 'linked' : 'waiting', names, partnerName: partner ? names[partner] || null : null, problem: null });
      if (linked && state.invite) {
        const code = state.invite.code;
        setState({ invite: null });
        remember({ invite: null });
        deleteDoc(doc(db, 'invites', code)).catch(() => {});
      }
    },
    (e) => {
      if ((e as { code?: string }).code === 'permission-denied') lostSpace();
      else setState({ status: 'error', problem: describe(e) });
    },
  );
  stopRecords = onSnapshot(
    collection(db, 'spaces', id, RECORDS),
    { includeMetadataChanges: true },
    (snap) => {
      setState({ online: !snap.metadata.fromCache, sending: snap.metadata.hasPendingWrites });
      const byKey = new Map<string, Map<string, RemoteRecord>>();
      for (const k of SHARED_KEYS) byKey.set(k, new Map());
      snap.forEach((d) => {
        const r = d.data() as RemoteRecord;
        byKey.get(r.key)?.set(r.id, r);
      });
      byKey.forEach((recs, key) => {
        merge(key, recs).catch(() => {});
      });
    },
    () => {},
  );
}

function detach() {
  stopSpace?.();
  stopRecords?.();
  stopSpace = stopRecords = null;
  space = null;
}

/** The space is gone or we are no longer in it: carry on alone, keeping our copy. */
function lostSpace() {
  detach();
  remember({ space: null, invite: null });
  setState({ status: 'unlinked', partnerName: null, names: {}, invite: null, online: false, sending: false });
}

/* ------------------------------ Records ----------------------------- */

type RemoteRecord = { key: string; id: string; updatedAt: string; deleted: boolean; by: string; data?: string };

function recordRef(key: string, id: string) {
  return doc(firebase().db, 'spaces', space!, RECORDS, `${key}~${id}`);
}

function upload(key: string, rec: StoredRecord) {
  if (!space) return;
  // Records made before sharing say by "me": send them with this phone's id.
  const r = (rec as { by?: string }).by === 'me' && state.me ? { ...rec, by: state.me } : rec;
  setDoc(recordRef(key, r.id), { key, id: r.id, updatedAt: r.updatedAt, deleted: false, by: state.me ?? '', data: JSON.stringify(r) }).catch(() => {});
}

function markDeleted(key: string, id: string) {
  if (!space) return;
  setDoc(recordRef(key, id), { key, id, updatedAt: nowISO(), deleted: true, by: state.me ?? '' }).catch(() => {});
}

/** Local change → send what changed to the space. */
function sendLocalChange(key: string, prev: unknown, next: unknown) {
  if (!space || !SHARED_KEYS.includes(key)) return;
  const before = new Map(((prev as StoredRecord[] | undefined) ?? []).map((r) => [r.id, r]));
  const now = new Set<string>();
  for (const r of (next as StoredRecord[]) ?? []) {
    now.add(r.id);
    const old = before.get(r.id);
    if (!old || JSON.stringify(old) !== JSON.stringify(r)) upload(key, r);
  }
  before.forEach((_, id) => {
    if (!now.has(id)) markDeleted(key, id);
  });
}

/**
 * Bring this phone's copy of one list in line with the space. For each record
 * the newer version wins; records only this phone has (or has newer) are sent.
 */
async function merge(key: string, remote: Map<string, RemoteRecord>) {
  const local = await load<StoredRecord[]>(key, []);
  const known = new Set(local.map((r) => r.id));
  const kept: StoredRecord[] = [];
  const toSend: StoredRecord[] = [];
  for (const mine of local) {
    const theirs = remote.get(mine.id);
    if (!theirs || mine.updatedAt > theirs.updatedAt) {
      kept.push(mine);
      toSend.push(mine);
    } else if (!theirs.deleted && theirs.data) {
      kept.push(JSON.parse(theirs.data));
    }
  }
  const added = [...remote.values()]
    .filter((r) => !r.deleted && r.data && !known.has(r.id))
    .sort((a, b) => b.id.localeCompare(a.id)) // ids start with the time they were made
    .map((r) => JSON.parse(r.data!) as StoredRecord);
  const next = [...added, ...kept];
  if (JSON.stringify(next) !== JSON.stringify(local)) await applyRemote(key, next);
  toSend.forEach((r) => upload(key, r));
}

/* ------------------------------ Photos ------------------------------ */
// Photos of logged dates are too big for the shared lists, so each one is its
// own document in the space: sent once when added, fetched only when shown.

const PHOTOS = 'photos';

export function canSharePhotos(): boolean {
  return space != null;
}

export async function sendPhoto(id: string, data: string): Promise<void> {
  if (!space) return;
  await setDoc(doc(firebase().db, 'spaces', space, PHOTOS, id), { id, by: state.me ?? '', data, updatedAt: nowISO() });
}

export async function fetchPhoto(id: string): Promise<string | null> {
  if (!space) return null;
  try {
    const snap = await getDoc(doc(firebase().db, 'spaces', space, PHOTOS, id));
    return snap.exists() ? (snap.data().data as string) : null;
  } catch {
    return null;
  }
}

export async function removePhoto(id: string): Promise<void> {
  if (!space) return;
  await deleteDoc(doc(firebase().db, 'spaces', space, PHOTOS, id)).catch(() => {});
}

/* --------------------------- Web reminders -------------------------- */
// The web app's upcoming reminders, for the free reminder sender
// (.github/workflows/reminders.yml). One document per phone, readable only by
// that phone and the sender (see firestore.rules).

export async function savePushQueue(data: { sub: string; items: { at: number; title: string; body: string }[] }): Promise<void> {
  if (!FIREBASE_CONFIG) return;
  const uid = await signIn();
  await setDoc(doc(firebase().db, 'pushQueue', uid), { ...data, gone: false, updatedAt: nowISO() }, { merge: true });
}

export async function deletePushQueue(): Promise<void> {
  if (!FIREBASE_CONFIG) return;
  const uid = await signIn();
  await deleteDoc(doc(firebase().db, 'pushQueue', uid)).catch(() => {});
}

/* ------------------------------ Actions ----------------------------- */

function newCode(): string {
  const bytes = new Uint8Array(8);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => CODE_LETTERS[b % CODE_LETTERS.length]).join('');
}

/** "abcd efgh", "ABCD-EFGH" → "ABCDEFGH". */
export function cleanCode(text: string): string {
  return text.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** "ABCDEFGH" → "ABCD-EFGH". */
export function showCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

async function run(job: () => Promise<void>): Promise<boolean> {
  setState({ busy: true, problem: null });
  try {
    await job();
    return true;
  } catch (e) {
    setState({ problem: describe(e) });
    return false;
  } finally {
    setState({ busy: false });
  }
}

async function saveName(name: string) {
  const n = name.trim().slice(0, 40);
  setState({ myName: n });
  await remember({ name: n });
}

export function setMyName(name: string): Promise<boolean> {
  return run(async () => {
    await saveName(name);
    if (space && state.me) await updateDoc(doc(firebase().db, 'spaces', space), { [`names.${state.me}`]: state.myName });
  });
}

/** Make a space (if there isn't one yet) and a fresh invite code for the partner. */
export function invitePartner(name?: string): Promise<boolean> {
  return run(async () => {
    if (name !== undefined) await saveName(name);
    const uid = await signIn();
    const { db } = firebase();
    let id = space;
    if (!id) {
      const ref = doc(collection(db, 'spaces'));
      await setDoc(ref, { members: [uid], names: { [uid]: state.myName }, created: serverTimestamp() });
      id = ref.id;
      await remember({ space: id });
      attach(id);
    }
    const code = newCode();
    const expires = Date.now() + INVITE_HOURS * 3600_000;
    await setDoc(doc(db, 'invites', code), { space: id, by: uid, expires: Timestamp.fromMillis(expires) });
    const invite = { code, expires };
    setState({ invite });
    await remember({ invite });
  });
}

/** Join the partner's space with the code they were given. */
export function joinWithCode(text: string, name?: string): Promise<boolean> {
  return run(async () => {
    if (name !== undefined) await saveName(name);
    const code = cleanCode(text);
    if (code.length !== 8) throw new Problem('An invite code has 8 letters and numbers, like ABCD-EFGH.');
    const uid = await signIn();
    const { db } = firebase();
    let target: string | undefined;
    try {
      const snap = await getDoc(doc(db, 'invites', code));
      target = snap.exists() ? (snap.data().space as string) : undefined;
    } catch {
      target = undefined;
    }
    if (!target) throw new Problem('That code did not work. Check the letters, or ask for a new code (a code lasts 24 hours).');
    if (target === space) throw new Problem('That is your own invite code. Your partner enters it on their phone.');
    try {
      await updateDoc(doc(db, 'spaces', target), { members: arrayUnion(uid), [`names.${uid}`]: state.myName, joinCode: code });
    } catch {
      throw new Problem('That space already has two people in it, or the code has run out. Ask your partner for a new code.');
    }
    deleteDoc(doc(db, 'invites', code)).catch(() => {});
    const old = space;
    if (old) updateDoc(doc(db, 'spaces', old), { members: arrayRemove(uid), [`names.${uid}`]: deleteField() }).catch(() => {});
    await remember({ space: target, invite: null });
    setState({ invite: null });
    attach(target);
  });
}

/** Stop sharing. Both phones keep their own copy of everything shared so far. */
export function stopSharing(): Promise<boolean> {
  return run(async () => {
    const uid = await signIn();
    const { db } = firebase();
    const id = space;
    const code = state.invite?.code;
    lostSpace();
    if (code) deleteDoc(doc(db, 'invites', code)).catch(() => {});
    if (id) await updateDoc(doc(db, 'spaces', id), { members: arrayRemove(uid), [`names.${uid}`]: deleteField() });
  });
}

class Problem extends Error {}

function describe(e: unknown): string {
  if (e instanceof Problem) return e.message;
  const code = (e as { code?: string })?.code ?? '';
  if (code.includes('network') || code === 'unavailable') return 'No connection right now. Try again when you are online.';
  if (code.includes('operation-not-allowed') || code.includes('admin-restricted')) return 'Sharing is not switched on in the online space yet (anonymous sign-in is off).';
  if (code === 'permission-denied') return 'The online space refused this. Its safety rules may not be published yet.';
  return 'Something went wrong. Please try again.';
}
