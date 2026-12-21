// Our calendar: the couple's shared calendar (Together → Our calendar).
//
// Two people with their own lives: each adds their own events and chooses, per
// event, what the other sees:
//   shared  – the partner sees the whole event
//   busy    – the partner sees only "Busy" at that time (details stay on this phone)
//   private – only on this phone
// Shared and "busy" events travel to the partner's phone through the shared
// list KEYS.calendar (see src/sync/sync.ts). The full details of "busy" and
// private events live in KEYS.calendarPrivate, which never leaves this phone.
//
// This file is plain logic (no screens): the event shape, colours, repeating
// events and dates.

import { daysBetween, StoredRecord } from '../store';

export type Repeat = 'none' | 'daily' | 'weekly' | 'fortnightly' | 'monthly' | 'yearly';
export type EventKind = 'event' | 'birthday' | 'anniversary';
/** Whose event, seen from the person who made it (`by`). */
export type Whose = 'by' | 'other' | 'both';
export type Visibility = 'shared' | 'busy' | 'private';
export type RemindFor = 'owner' | 'both';

export type CalEvent = StoredRecord & {
  title: string;
  kind: EventKind;
  /** Sign-in id of whoever made it ("me" before sharing is set up). */
  by: string;
  whose: Whose;
  visibility: Visibility;
  /** First (or only) day, "YYYY-MM-DD". For birthdays: the birth date. */
  date: string;
  allDay: boolean;
  /** "HH:MM", when not all day. */
  start?: string;
  end?: string;
  /** How many days an all-day event lasts (holidays, trips). Default 1. */
  days?: number;
  repeat: Repeat;
  /** Weekly and fortnightly: which weekdays (0 = Sunday). */
  weekdays?: number[];
  /** Last day it repeats, inclusive. */
  until?: string;
  /** Days left out of a repeating event. */
  skip?: string[];
  category: CategoryKey;
  color: ColorKey;
  /** Minutes before the start. All-day events count from midnight, so -480 is 8:00 that morning. */
  remind: number[];
  remindFor: RemindFor;
  place?: string;
  notes?: string;
  /** The "Busy" copy the partner sees points at the full event on its owner's phone. */
  busyOf?: string;
  /** UID from an imported calendar file, so the same file is not imported twice. */
  importUid?: string;
};

/* ------------------------------ Colours ----------------------------- */

export type ColorKey = 'gold' | 'ember' | 'rose' | 'red' | 'sage' | 'teal' | 'lapis' | 'violet' | 'stone';

/** Colours chosen to read well on the dark candlelit ground. */
export const EVENT_COLORS: { key: ColorKey; name: string; hex: string }[] = [
  { key: 'gold', name: 'Gold', hex: '#D2AE5C' },
  { key: 'ember', name: 'Ember', hex: '#E0806A' },
  { key: 'rose', name: 'Rose', hex: '#D98BA6' },
  { key: 'red', name: 'Red', hex: '#D45A57' },
  { key: 'sage', name: 'Sage', hex: '#9DBB7E' },
  { key: 'teal', name: 'Teal', hex: '#6FB7AE' },
  { key: 'lapis', name: 'Lapis', hex: '#8FA8D6' },
  { key: 'violet', name: 'Violet', hex: '#B596C4' },
  { key: 'stone', name: 'Stone', hex: '#A39276' },
];

export function colorHex(key: ColorKey | undefined): string {
  return EVENT_COLORS.find((c) => c.key === key)?.hex ?? EVENT_COLORS[0].hex;
}

/* ----------------------------- Categories --------------------------- */

export type CategoryKey =
  | 'date' | 'together' | 'travel' | 'home' | 'church' | 'family' | 'friends'
  | 'work' | 'health' | 'birthday' | 'anniversary' | 'other';

/** What an event is, for colours and for "Looking back". Each has its own colour. */
export const CATEGORIES: { key: CategoryKey; name: string; color: ColorKey }[] = [
  { key: 'date', name: 'Date', color: 'ember' },
  { key: 'together', name: 'Time together', color: 'gold' },
  { key: 'travel', name: 'Holiday & travel', color: 'teal' },
  { key: 'home', name: 'Cooking & groceries', color: 'sage' },
  { key: 'church', name: 'Church & prayer', color: 'violet' },
  { key: 'family', name: 'Family', color: 'rose' },
  { key: 'friends', name: 'Friends', color: 'lapis' },
  { key: 'work', name: 'Work & study', color: 'stone' },
  { key: 'health', name: 'Health & sport', color: 'sage' },
  { key: 'birthday', name: 'Birthday', color: 'rose' },
  { key: 'anniversary', name: 'Anniversary', color: 'red' },
  { key: 'other', name: 'Other', color: 'lapis' },
];

export function categoryOf(key: CategoryKey | undefined) {
  return CATEGORIES.find((c) => c.key === key) ?? CATEGORIES[CATEGORIES.length - 1];
}

/* ------------------------------ Whose ------------------------------- */

/** Did this phone make the event? */
export function madeByMe(ev: Pick<CalEvent, 'by'>, me: string | null): boolean {
  return !ev.by || ev.by === 'me' || (me != null && ev.by === me);
}

/** Whose event it is, from the point of view of the person holding this phone. */
export function whoseFor(ev: Pick<CalEvent, 'by' | 'whose'>, me: string | null): 'mine' | 'theirs' | 'ours' {
  if (ev.whose === 'both') return 'ours';
  const mineByMaker = ev.whose === 'by';
  return mineByMaker === madeByMe(ev, me) ? 'mine' : 'theirs';
}

/** The `whose` to store for a choice made on this phone. */
export function whoseToStore(choice: 'mine' | 'theirs' | 'ours', by: string, me: string | null): Whose {
  if (choice === 'ours') return 'both';
  const byMe = madeByMe({ by }, me);
  return (choice === 'mine') === byMe ? 'by' : 'other';
}

/** Should this phone remind about the event? */
export function remindsMe(ev: CalEvent, me: string | null): boolean {
  if (!ev.remind?.length) return false;
  if (ev.busyOf) return false; // the owner's own phone reminds from the full event
  return ev.remindFor === 'both' || whoseFor(ev, me) !== 'theirs';
}

/* ------------------------------ Dates ------------------------------- */

const pad = (n: number) => String(n).padStart(2, '0');

export function parseISO(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

export function isoOf(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Day number, for arithmetic on "YYYY-MM-DD" (days since 1970-01-01). */
export function dayNo(iso: string): number {
  const { y, m, d } = parseISO(iso);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function isoFromDayNo(n: number): string {
  const dt = new Date(n * 86_400_000);
  return isoOf(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function weekdayOf(iso: string): number {
  return (dayNo(iso) + 4) % 7; // 1970-01-01 was a Thursday
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Minutes after midnight for "HH:MM". */
export function minutesOf(hhmm: string | undefined): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm ?? '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
}

/** "19:30" → "7:30 pm". */
export function showTime(hhmm: string | undefined): string {
  if (!hhmm) return '';
  const total = minutesOf(hhmm);
  const h = Math.floor(total / 60);
  const m = total % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${m ? `:${pad(m)}` : ''} ${h < 12 ? 'am' : 'pm'}`;
}

/** "7pm", "19:30", "7.30 pm", "730" → "19:00"/"19:30", or null if unreadable. */
export function readTime(text: string): string | null {
  const t = text.trim().toLowerCase().replace(/\s+/g, '');
  if (!t) return null;
  const m = /^(\d{1,2})(?:[:.h]?(\d{2}))?(am|pm|a|p)?$/.exec(t);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  const ap = m[3];
  if (min > 59) return null;
  if (ap) {
    if (h < 1 || h > 12) return null;
    if (ap.startsWith('p') && h !== 12) h += 12;
    if (ap.startsWith('a') && h === 12) h = 0;
  } else if (h > 23) return null;
  return `${pad(h)}:${pad(min)}`;
}

/* --------------------------- Repeating ------------------------------ */

/**
 * The start days of an event's occurrences that begin between `from` and `to`
 * (inclusive, "YYYY-MM-DD"), in order.
 */
export function startsBetween(ev: CalEvent, from: string, to: string): string[] {
  const first = dayNo(ev.date);
  const lo = Math.max(dayNo(from), first);
  let hi = dayNo(to);
  if (ev.until) hi = Math.min(hi, dayNo(ev.until));
  if (hi < lo) return [];
  const skip = new Set(ev.skip ?? []);
  const out: string[] = [];
  const push = (n: number) => {
    const iso = isoFromDayNo(n);
    if (!skip.has(iso)) out.push(iso);
  };
  const { m: m0, d: d0 } = parseISO(ev.date);

  switch (ev.repeat) {
    case 'none':
      if (first >= lo && first <= hi) push(first);
      break;
    case 'daily':
      for (let n = lo; n <= hi; n++) push(n);
      break;
    case 'weekly':
    case 'fortnightly': {
      const days = ev.weekdays?.length ? ev.weekdays : [weekdayOf(ev.date)];
      const week0 = Math.floor((first + 4) / 7); // weeks run Sunday to Saturday
      for (let n = lo; n <= hi; n++) {
        if (!days.includes((n + 4) % 7)) continue;
        if (ev.repeat === 'fortnightly' && (Math.floor((n + 4) / 7) - week0) % 2 !== 0) continue;
        push(n);
      }
      break;
    }
    case 'monthly': {
      const a = parseISO(isoFromDayNo(lo));
      for (let y = a.y, m = a.m; ; m === 12 ? (y++, (m = 1)) : m++) {
        if (dayNo(isoOf(y, m, 1)) > hi) break;
        if (d0 > daysInMonth(y, m)) continue; // e.g. no 31 April: that month is left out
        const n = dayNo(isoOf(y, m, d0));
        if (n >= lo && n <= hi) push(n);
      }
      break;
    }
    case 'yearly': {
      const ya = parseISO(isoFromDayNo(lo)).y;
      const yb = parseISO(isoFromDayNo(hi)).y;
      for (let y = ya; y <= yb; y++) {
        // A 29 February birthday is kept on 28 February in other years.
        const d = Math.min(d0, daysInMonth(y, m0));
        const n = dayNo(isoOf(y, m0, d));
        if (n >= lo && n <= hi) push(n);
      }
      break;
    }
  }
  return out;
}

export type Occurrence = {
  ev: CalEvent;
  /** The day this occurrence starts. */
  start: string;
  /** The day being shown, for events lasting several days. */
  day: string;
  /** 1-based day of a several-day event, and how many days it lasts. */
  dayOf: number;
  span: number;
};

function span(ev: CalEvent): number {
  return ev.allDay ? Math.max(1, ev.days ?? 1) : 1;
}

/** Everything happening on each day from `from` to `to`, by day. */
export function occurrencesByDay(events: CalEvent[], from: string, to: string): Map<string, Occurrence[]> {
  const out = new Map<string, Occurrence[]>();
  const a = dayNo(from);
  const b = dayNo(to);
  for (const ev of events) {
    const len = span(ev);
    for (const start of startsBetween(ev, isoFromDayNo(a - len + 1), to)) {
      const s = dayNo(start);
      for (let i = 0; i < len; i++) {
        const n = s + i;
        if (n < a || n > b) continue;
        const day = isoFromDayNo(n);
        if (!out.has(day)) out.set(day, []);
        out.get(day)!.push({ ev, start, day, dayOf: i + 1, span: len });
      }
    }
  }
  out.forEach((list) => list.sort(byTime));
  return out;
}

/** All-day first, then by start time, then by title. */
export function byTime(a: Occurrence, b: Occurrence): number {
  if (a.ev.allDay !== b.ev.allDay) return a.ev.allDay ? -1 : 1;
  const t = minutesOf(a.ev.start) - minutesOf(b.ev.start);
  return t || a.ev.title.localeCompare(b.ev.title);
}

/** The next time an event starts on or after `from`, or null. */
export function nextStart(ev: CalEvent, from: string, withinDays = 800): string | null {
  return startsBetween(ev, from, isoFromDayNo(dayNo(from) + withinDays))[0] ?? null;
}

/** The moment a reminder goes off, as a local Date. */
export function reminderAt(ev: CalEvent, start: string, minutesBefore: number): Date {
  const { y, m, d } = parseISO(start);
  const at = ev.allDay ? 0 : minutesOf(ev.start);
  return new Date(y, m - 1, d, 0, at - minutesBefore, 0);
}

/* ---------------------------- Wording ------------------------------- */

const ORD = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

/** "turns 30", "3rd anniversary": for birthdays and anniversaries on a given day. */
export function milestone(ev: CalEvent, start: string): string | null {
  if (ev.kind !== 'birthday' && ev.kind !== 'anniversary') return null;
  const years = parseISO(start).y - parseISO(ev.date).y;
  if (years <= 0) return null;
  return ev.kind === 'birthday' ? `turns ${years}` : `${ORD(years)} anniversary`;
}

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "Monday 21 December". */
export function showDay(iso: string, withYear = false): string {
  const { y, m, d } = parseISO(iso);
  return `${WEEKDAY_LONG[weekdayOf(iso)]} ${d} ${MONTHS[m - 1]}${withYear ? ` ${y}` : ''}`;
}

/** "Every Tuesday and Thursday", "Every year", "Once". */
export function repeatLine(ev: CalEvent): string {
  const until = ev.until ? `, until ${showDay(ev.until, true)}` : '';
  const days = (ev.weekdays?.length ? ev.weekdays : [weekdayOf(ev.date)]).slice().sort();
  const names = days.map((x) => WEEKDAY_LONG[x]);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  switch (ev.repeat) {
    case 'daily': return `Every day${until}`;
    case 'weekly': return `Every ${list}${until}`;
    case 'fortnightly': return `Every other ${list}${until}`;
    case 'monthly': return `Every month on the ${ORD(parseISO(ev.date).d)}${until}`;
    case 'yearly': return `Every year${until}`;
    default: return '';
  }
}

/** "7 pm – 9 pm", "All day", "All day · day 2 of 5". */
export function timeLine(o: Occurrence | { ev: CalEvent; dayOf?: number; span?: number }): string {
  const ev = o.ev;
  if (ev.allDay) {
    const s = o.span ?? span(ev);
    return s > 1 ? (o.dayOf ? `All day · day ${o.dayOf} of ${s}` : `All day · ${s} days`) : 'All day';
  }
  return ev.end ? `${showTime(ev.start)} – ${showTime(ev.end)}` : showTime(ev.start);
}

/** "in 3 days", "tomorrow", "today". */
export function whenLine(from: string, day: string): string {
  const n = daysBetween(from, day);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n < 7) return `on ${WEEKDAY_LONG[weekdayOf(day)]}`;
  return `in ${n} days`;
}

/** Reminder choices: label and minutes before. */
export const TIMED_REMINDERS: { label: string; min: number }[] = [
  { label: 'At the time', min: 0 },
  { label: '15 min before', min: 15 },
  { label: '1 hour before', min: 60 },
  { label: '1 day before', min: 1440 },
  { label: '1 week before', min: 10080 },
];
export const ALLDAY_REMINDERS: { label: string; min: number }[] = [
  { label: 'That morning (8 am)', min: -480 },
  { label: 'The day before (8 am)', min: 960 },
  { label: 'A week before (8 am)', min: 9600 },
];

export function reminderLabel(ev: Pick<CalEvent, 'allDay'>, min: number): string {
  const list = ev.allDay ? ALLDAY_REMINDERS : TIMED_REMINDERS;
  const hit = list.find((r) => r.min === min);
  if (hit) return hit.label;
  if (min < 60) return `${min} min before`;
  if (min < 1440) return `${Math.round(min / 60)} hours before`;
  return `${Math.round(min / 1440)} days before`;
}
