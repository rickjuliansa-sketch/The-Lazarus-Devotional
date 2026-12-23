// "When are we both free?": open stretches in the coming weeks when neither of
// you has anything in Our calendar. It only knows what is in this calendar.

import { CalEvent, dayNo, isoFromDayNo, minutesOf, occurrencesByDay, weekdayOf } from './model';

export type FreeSlot = { day: string; from: number; to: number };

export type FreeOptions = {
  days: number;
  /** Minutes after midnight. */
  weekday: { from: number; to: number };
  weekend: { from: number; to: number };
  minLength: number;
};

export const DEFAULT_FREE: FreeOptions = {
  days: 21,
  weekday: { from: 18 * 60, to: 22 * 60 },
  weekend: { from: 10 * 60, to: 22 * 60 },
  minLength: 120,
};

export function freeTogether(events: CalEvent[], today: string, nowMinutes: number, opt: FreeOptions = DEFAULT_FREE): FreeSlot[] {
  const end = isoFromDayNo(dayNo(today) + opt.days - 1);
  const byDay = occurrencesByDay(events, today, end);
  const out: FreeSlot[] = [];
  for (let i = 0; i < opt.days; i++) {
    const day = isoFromDayNo(dayNo(today) + i);
    const wd = weekdayOf(day);
    const win = wd === 0 || wd === 6 ? opt.weekend : opt.weekday;
    let from = win.from;
    if (i === 0) from = Math.max(from, Math.ceil(nowMinutes / 30) * 30);
    const busy: [number, number][] = [];
    let wholeDay = false;
    for (const o of byDay.get(day) ?? []) {
      const ev = o.ev;
      if (ev.allDay) {
        // Birthdays and anniversaries don't fill the day; trips and other all-day plans do.
        if (ev.kind === 'event') wholeDay = true;
        continue;
      }
      const s = minutesOf(ev.start);
      let e = ev.end ? minutesOf(ev.end) : s + 60;
      if (e <= s) e = 24 * 60; // runs past midnight
      busy.push([s, e]);
    }
    if (wholeDay) continue;
    busy.sort((a, b) => a[0] - b[0]);
    let cursor = from;
    for (const [s, e] of busy) {
      if (e <= cursor) continue;
      if (s >= win.to) break;
      if (s - cursor >= opt.minLength) out.push({ day, from: cursor, to: Math.min(s, win.to) });
      cursor = Math.max(cursor, e);
    }
    if (win.to - cursor >= opt.minLength) out.push({ day, from: cursor, to: win.to });
  }
  return out;
}

/** 1110 → "18:30". */
export function hhmm(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}
