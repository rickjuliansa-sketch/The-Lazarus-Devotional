// A tiny typed key-value store for the user's own data (prayer requests, names,
// journal, reading plans, settings). Everything stays on this device: AsyncStorage
// on phones, localStorage on the web.
//
// SYNC: all reads and writes go through this file. The shared parts of Together
// (see SHARED_KEYS) are also sent to the couple's private online space by
// src/sync/sync.ts, which listens here through `onLocalWrite` and puts the
// partner's changes back with `applyRemote`.

import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'wt:';

/** Every stored record carries an id and the time it last changed. */
export type StoredRecord = { id: string; updatedAt: string };

/** Storage keys, kept together so nothing collides. */
export const KEYS = {
  prayerRequests: 'prayer-requests',
  names: 'names',
  namesInPrayer: 'names-in-prayer',
  journal: 'journal',
  readingPlans: 'reading-plans',
  books: 'books',
  sharing: 'sharing',
  calendar: 'calendar', // shared: events the partner may see (full, or as "Busy")
  calendarPrivate: 'calendar-private', // this phone only: private events and the details of "Busy" ones
  memories: 'memories', // shared: dates we logged, with notes and photos (photos: src/our-calendar/photos.ts)
  locations: 'locations', // shared: "where I am", one record per person, only when they tap Share
  couple: 'couple', // shared: "together since" and other settings for the two of you
} as const;

/** Lists that two linked phones share. Journal, names and private calendar events stay on this device. */
export const SHARED_KEYS: readonly string[] = [KEYS.prayerRequests, KEYS.readingPlans, KEYS.books, KEYS.calendar, KEYS.memories, KEYS.locations, KEYS.couple];

type WriteHook = (key: string, prev: unknown, next: unknown) => void;
let writeHook: WriteHook | null = null;

/** The sync layer registers here to hear about every local change. */
export function onLocalWrite(hook: WriteHook | null): void {
  writeHook = hook;
}

const cache = new Map<string, unknown>();
const listeners = new Map<string, Set<(v: unknown) => void>>();

export async function load<T>(key: string, initial: T): Promise<T> {
  if (cache.has(key)) return cache.get(key) as T;
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    const v = raw == null ? initial : (JSON.parse(raw) as T);
    cache.set(key, v);
    return v;
  } catch {
    return initial;
  }
}

export async function write<T>(key: string, value: T): Promise<void> {
  const prev = cache.get(key);
  await put(key, value);
  if (writeHook) {
    try {
      writeHook(key, prev, value);
    } catch {
      // Sharing problems never stop the app from saving on this device.
    }
  }
}

/** Store a value that came from the partner's phone, without echoing it back. */
export async function applyRemote<T>(key: string, value: T): Promise<void> {
  await put(key, value);
}

async function put<T>(key: string, value: T): Promise<void> {
  cache.set(key, value);
  listeners.get(key)?.forEach((f) => f(value));
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: the value still lives in memory for this session.
  }
}

/** Hear about every change to one key (local or from the partner). Returns a stop function. */
export function subscribe(key: string, f: (v: unknown) => void): () => void {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key)!.add(f);
  return () => listeners.get(key)?.delete(f);
}

/**
 * Like useState, but kept on the device. Every component using the same key
 * sees the same value. `ready` is false until the stored value has loaded.
 */
export function useStored<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(() => (cache.has(key) ? (cache.get(key) as T) : initial));
  const [ready, setReady] = useState(cache.has(key));
  const current = useRef(value);
  current.current = value;

  useEffect(() => {
    let alive = true;
    load(key, initial).then((v) => {
      if (alive) {
        setValue(v);
        setReady(true);
      }
    });
    const f = (v: unknown) => setValue(v as T);
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key)!.add(f);
    return () => {
      alive = false;
      listeners.get(key)?.delete(f);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = (cache.has(key) ? cache.get(key) : current.current) as T;
      const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
      write(key, v);
    },
    [key],
  );

  return [value, set, ready];
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function nowISO(): string {
  return new Date().toISOString();
}

/** Today's local date as "YYYY-MM-DD". */
export function todayISO(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Helpers for a stored list of records. */
export function useRecords<T extends StoredRecord>(key: string) {
  const [items, setItems, ready] = useStored<T[]>(key, []);
  const add = (r: Omit<T, 'id' | 'updatedAt'>) => {
    const rec = { ...r, id: newId(), updatedAt: nowISO() } as T;
    setItems((xs) => [rec, ...xs]);
    return rec;
  };
  const update = (id: string, patch: Partial<T>) =>
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch, updatedAt: nowISO() } : x)));
  const remove = (id: string) => setItems((xs) => xs.filter((x) => x.id !== id));
  return { items, add, update, remove, ready, setItems };
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-12-20" (or a full ISO time) → "20 December 2026". */
export function fmtISO(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTH_NAMES[Number(m[2]) - 1]} ${m[1]}`;
}

/** Move a "YYYY-MM-DD" date by n days. */
export function shiftISO(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return todayISO(new Date(y, m - 1, d + n));
}

/** Whole days from a to b ("YYYY-MM-DD"). */
export function daysBetween(a: string, b: string): number {
  const p = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((p(b) - p(a)) / 86_400_000);
}
