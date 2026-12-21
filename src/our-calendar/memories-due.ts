// "Remember this?": which logged dates and milestones to bring back on a day.
// A memory comes back one month later, six months later, and every year on
// its day. Daily photo moments come back only on their yearly day.

import type { Memory } from './data';
import { parseISO } from './model';

export type DueMemory = { memory: Memory; ago: string };

function monthsLater(iso: string, n: number): string | null {
  const { y, m, d } = parseISO(iso);
  const total = m - 1 + n;
  const yy = y + Math.floor(total / 12);
  const mm = (total % 12) + 1;
  const dim = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  if (d > dim) return null;
  return `${yy}-${String(mm).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function memoryReminders(memories: Memory[], day: string): DueMemory[] {
  const out: DueMemory[] = [];
  const { y } = parseISO(day);
  for (const memory of memories) {
    if (!memory.date || memory.date >= day) continue;
    const years = y - parseISO(memory.date).y;
    if (years >= 1 && monthsLater(memory.date, years * 12) === day) {
      out.push({ memory, ago: years === 1 ? 'A year ago today' : `${years} years ago today` });
      continue;
    }
    if (memory.kind === 'moment') continue;
    if (monthsLater(memory.date, 1) === day) out.push({ memory, ago: 'A month ago today' });
    else if (monthsLater(memory.date, 6) === day) out.push({ memory, ago: 'Six months ago today' });
  }
  // Milestones first, then dates, then the oldest.
  const rank = (m: Memory) => (m.kind === 'milestone' ? 0 : m.kind === 'date' ? 1 : 2);
  return out.sort((a, b) => rank(a.memory) - rank(b.memory) || a.memory.date.localeCompare(b.memory.date));
}
