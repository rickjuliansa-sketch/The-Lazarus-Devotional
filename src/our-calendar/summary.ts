// One line about Our calendar for the Together page.

import { todayISO } from '../store';
import { CalEvent, dayNo, isoFromDayNo, occurrencesByDay, showTime, whenLine } from './model';

export function calendarSummary(events: CalEvent[], _me: string | null): string {
  if (!events.length) return 'Plans, birthdays and anniversaries, and when you are both free';
  const today = todayISO();
  const now = new Date();
  const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const byDay = occurrencesByDay(events.filter((e) => !e.busyOf), today, isoFromDayNo(dayNo(today) + 13));
  for (let i = 0; i < 14; i++) {
    const day = isoFromDayNo(dayNo(today) + i);
    const next = (byDay.get(day) ?? []).find((o) => o.dayOf === 1 && (i > 0 || o.ev.allDay || (o.ev.start ?? '') >= nowHHMM));
    if (next) return `Next: ${next.ev.title}, ${whenLine(today, day)}${next.ev.allDay ? '' : ` at ${showTime(next.ev.start)}`}`;
  }
  return 'Nothing planned in the next two weeks';
}
