import brenton from './data/brenton.json';
import type { DayInfo } from './calendar';

// Bible text: the Modern Brenton Septuagint (Brenton 1844, updated by Adam Boyd, archaic forms removed; CC0).
// Brenton covers the Old Testament only, so the daily Epistle and Gospel
// need a separate public-domain New Testament (open decision).

type Verse = [number, string];
const BOOKS = brenton as unknown as Record<string, Record<string, Verse[]>>;

export function chapter(book: string, ch: number): Verse[] {
  return BOOKS[book]?.[String(ch)] ?? [];
}

// The Psalter is divided into 20 kathismata (LXX numbering).
// Divisions checked against a printed Orthodox Psalter (2026-12-20).
export const KATHISMATA: [number, number][] = [
  [1, 8], [9, 16], [17, 23], [24, 31], [32, 36], [37, 45], [46, 54], [55, 63], [64, 69], [70, 76],
  [77, 84], [85, 90], [91, 100], [101, 104], [105, 108], [109, 117], [118, 118], [119, 133], [134, 142], [143, 150],
];

export type Reading = { title: string; subtitle: string; book: string; chapters: number[] };

/**
 * Interim daily reading plan, until the full Russian Orthodox lectionary
 * (daily Epistle and Gospel) is added:
 *  - one kathisma of the Psalter, cycling through all 20;
 *  - the chapter of Proverbs matching the (Julian) day of the month.
 */
export function readingsFor(day: DayInfo): Reading[] {
  const k = ((day.jdn % 20) + 20) % 20;
  const [a, b] = KATHISMATA[k];
  const psalms = Array.from({ length: b - a + 1 }, (_, i) => a + i);
  return [
    {
      title: `Psalter: Kathisma ${k + 1}`,
      subtitle: a === b ? `Psalm ${a}` : `Psalms ${a}–${b}`,
      book: 'Psalms',
      chapters: psalms,
    },
    {
      title: `Proverbs ${day.julian.d}`,
      subtitle: 'One chapter for each day of the month',
      book: 'Proverbs',
      chapters: [day.julian.d],
    },
  ];
}
