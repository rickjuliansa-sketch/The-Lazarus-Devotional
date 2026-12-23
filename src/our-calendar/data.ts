// The couple's records, and the rules for keeping them in the right place.
// Shared lists travel to the partner's phone (src/sync/sync.ts); the private
// calendar list never leaves this phone.

import { KEYS, newId, nowISO, StoredRecord, todayISO, useRecords, useStored, write, load } from '../store';
import { myId, useSharing } from '../sync/sync';
import { CalEvent, madeByMe } from './model';

/* ------------------------------ Calendar ---------------------------- */

export type EventDraft = Omit<CalEvent, 'id' | 'updatedAt' | 'by' | 'busyOf'>;

/** What the partner sees of a "Busy" event: the time, nothing else. */
function busyCopy(ev: CalEvent): CalEvent {
  return {
    id: `busy-${ev.id}`,
    updatedAt: ev.updatedAt,
    by: ev.by,
    busyOf: ev.id,
    title: 'Busy',
    kind: 'event',
    category: 'other',
    color: 'stone',
    whose: ev.whose,
    visibility: 'busy',
    date: ev.date,
    allDay: ev.allDay,
    start: ev.start,
    end: ev.end,
    days: ev.days,
    repeat: ev.repeat,
    weekdays: ev.weekdays,
    until: ev.until,
    skip: ev.skip,
    remind: [],
    remindFor: 'owner',
  };
}

/**
 * Every event this phone should show: shared events, private ones, and for the
 * partner's "Busy" events only the busy block. Our own "Busy" events are shown
 * with their full details (from the private list).
 */
export function useCalendar() {
  const shared = useRecords<CalEvent>(KEYS.calendar);
  const mine = useRecords<CalEvent>(KEYS.calendarPrivate);
  const sharing = useSharing();
  const privateIds = new Set(mine.items.map((e) => e.id));
  const events = [...shared.items.filter((e) => !(e.busyOf && privateIds.has(e.busyOf))), ...mine.items];
  const ready = shared.ready && mine.ready;

  const save = (draft: EventDraft, old?: CalEvent): CalEvent => {
    const ev: CalEvent = { ...draft, id: old?.id ?? newId(), by: old?.by ?? myId(), updatedAt: nowISO() };
    // Clear out the old places, then write to the right list(s).
    const inShared = (x: CalEvent) => x.id === ev.id || x.busyOf === ev.id;
    if (ev.visibility === 'shared') {
      mine.setItems((xs) => xs.filter((x) => x.id !== ev.id));
      shared.setItems((xs) => [ev, ...xs.filter((x) => !inShared(x))]);
    } else {
      mine.setItems((xs) => [ev, ...xs.filter((x) => x.id !== ev.id)]);
      shared.setItems((xs) => {
        const rest = xs.filter((x) => !inShared(x));
        return ev.visibility === 'busy' ? [busyCopy(ev), ...rest] : rest;
      });
    }
    return ev;
  };

  const remove = (ev: CalEvent) => {
    mine.setItems((xs) => xs.filter((x) => x.id !== ev.id));
    shared.setItems((xs) => xs.filter((x) => x.id !== ev.id && x.busyOf !== ev.id));
  };

  /** Leave one day out of a repeating event. */
  const skipDay = (ev: CalEvent, day: string) => {
    const { id: _id, updatedAt: _u, by: _b, busyOf: _bo, ...draft } = ev;
    save({ ...draft, skip: [...(ev.skip ?? []), day] }, ev);
  };

  const importMany = (drafts: EventDraft[]) => {
    const now = nowISO();
    const made = drafts.map((d) => ({ ...d, id: newId(), by: myId(), updatedAt: now }) as CalEvent);
    const sharedOnes = made.filter((e) => e.visibility === 'shared');
    const privateOnes = made.filter((e) => e.visibility !== 'shared');
    if (privateOnes.length) mine.setItems((xs) => [...privateOnes, ...xs]);
    const busy = privateOnes.filter((e) => e.visibility === 'busy').map(busyCopy);
    if (sharedOnes.length || busy.length) shared.setItems((xs) => [...sharedOnes, ...busy, ...xs]);
    return made.length;
  };

  return { events, ready, save, remove, skipDay, importMany, me: sharing.me, sharing };
}

/** Can this phone change the event? The partner's "Busy" blocks can't be opened. */
export function canEdit(ev: CalEvent, me: string | null): boolean {
  return !ev.busyOf || madeByMe(ev, me);
}

/** For reminders: every event on this phone, read without a screen. */
export async function loadAllEvents(): Promise<CalEvent[]> {
  const shared = await load<CalEvent[]>(KEYS.calendar, []);
  const mine = await load<CalEvent[]>(KEYS.calendarPrivate, []);
  const ids = new Set(mine.map((e) => e.id));
  return [...shared.filter((e) => !(e.busyOf && ids.has(e.busyOf))), ...mine];
}

/* ------------------------------ Memories ---------------------------- */

export type MemoryKind = 'date' | 'milestone' | 'moment';

/** A logged date, a milestone ("first time we…") or a moment worth keeping. */
export type Memory = StoredRecord & {
  by: string;
  kind: MemoryKind;
  date: string;
  title: string;
  note?: string;
  place?: string;
  photos: string[];
  /** The calendar event it came from, if any. */
  eventId?: string;
  /** Daily photo moment: when it was taken. */
  postedAt?: string;
};

export function useMemories() {
  const api = useRecords<Memory>(KEYS.memories);
  const sorted = [...api.items].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  return { ...api, sorted };
}

export const MEMORY_KIND: Record<MemoryKind, string> = { date: 'Date', milestone: 'Milestone', moment: 'Moment' };

/* ------------------------------- Couple ----------------------------- */

export type CoupleInfo = StoredRecord & { togetherSince?: string };

export function useCouple() {
  const [items, setItems, ready] = useStored<CoupleInfo[]>(KEYS.couple, []);
  const info = items.find((x) => x.id === 'couple') ?? { id: 'couple', updatedAt: '' };
  const update = (patch: Partial<CoupleInfo>) =>
    setItems((xs) => [{ ...info, ...patch, id: 'couple', updatedAt: nowISO() }, ...xs.filter((x) => x.id !== 'couple')]);
  return { info, update, ready };
}

/* ------------------------------ Location ---------------------------- */

export type SharedLocation = StoredRecord & { by: string; lat: number; lon: number; accuracy: number; at: string };

export function useLocations() {
  return useRecords<SharedLocation>(KEYS.locations);
}

/** Put this phone's place in the shared list (one record per person). */
export async function shareMyLocation(pos: { lat: number; lon: number; accuracy: number }): Promise<void> {
  const id = `loc-${myId()}`;
  const list = await load<SharedLocation[]>(KEYS.locations, []);
  const rec: SharedLocation = { id, by: myId(), ...pos, at: nowISO(), updatedAt: nowISO() };
  await write(KEYS.locations, [rec, ...list.filter((x) => x.id !== id && !(x.by === 'me' && id !== 'loc-me'))]);
}

export async function stopSharingLocation(): Promise<void> {
  const list = await load<SharedLocation[]>(KEYS.locations, []);
  const me = myId();
  await write(KEYS.locations, list.filter((x) => !madeByMe(x, me)));
}

/** A place shared more than 12 hours ago is taken away when the app opens. */
export async function clearOldLocation(): Promise<void> {
  const list = await load<SharedLocation[]>(KEYS.locations, []);
  const me = myId();
  const cutoff = Date.now() - 12 * 3600_000;
  const keep = list.filter((x) => !(madeByMe(x, me) && Date.parse(x.at) < cutoff));
  if (keep.length !== list.length) await write(KEYS.locations, keep);
}

export { todayISO };
