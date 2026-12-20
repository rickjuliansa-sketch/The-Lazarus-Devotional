// Seasonal journeys: a short daily reflection through the Nativity Fast, Great
// Lent and Holy Week (src/data/journeys.json). Display helpers only.

import data from './data/journeys.json';
import { DayInfo, paschaJDN } from './calendar';
import type { Quote } from './library';

export type JourneyDay = {
  day: number;
  title: string;
  feast?: string;
  julian?: string; // "MM-DD" (Nativity Fast)
  pdist?: number; // days from Pascha (Great Lent, Holy Week)
  reading?: { reference: string; note?: string };
  reflection: string;
  practice?: string;
  quote?: Quote;
  prayer?: { title: string; text: string };
};

export type Journey = {
  id: string;
  title: string;
  subtitle: string;
  intro: string;
  closing: string;
  days: JourneyDay[];
};

const D = data as unknown as Record<string, Journey>;

/** In the order of the Church year (from November). */
export const JOURNEYS: Journey[] = ['nativity-fast', 'great-lent', 'holy-week'].map((k) => D[k]).filter(Boolean);

export function journeyById(id: string): Journey | undefined {
  return D[id];
}

/** The journey day for a date, if one falls on it. */
export function journeyDayFor(day: DayInfo): { journey: Journey; day: JourneyDay } | null {
  const key = `${String(day.julian.m).padStart(2, '0')}-${String(day.julian.d).padStart(2, '0')}`;
  const nf = D['nativity-fast'];
  const n = nf?.days.find((x) => x.julian === key);
  if (n) return { journey: nf, day: n };
  // Same rule as lectionary.ts: Pascha of the Julian year. Only −48…0 matters here.
  const pdist = day.jdn - paschaJDN(day.julian.y);
  if (pdist < -48 || pdist > 0) return null;
  for (const id of ['great-lent', 'holy-week']) {
    const j = D[id];
    const d = j?.days.find((x) => x.pdist === pdist);
    if (d) return { journey: j, day: d };
  }
  return null;
}

/** First paragraph of a reflection, and whether there is more. */
export function firstParagraph(text: string): { first: string; more: boolean } {
  const parts = text.split(/\n\s*\n/);
  return { first: parts[0].trim(), more: parts.length > 1 };
}

/** The whole day as plain text, for reading aloud. */
export function journeyDayText(d: JourneyDay): string {
  return [
    d.title,
    d.reflection,
    d.reading ? `Reading: ${d.reading.reference}.` : '',
    d.practice ? `Practice: ${d.practice}` : '',
    d.quote ? `${d.quote.text} ${d.quote.author ?? ''}.` : '',
    d.prayer ? `${d.prayer.title}. ${d.prayer.text}` : '',
  ].filter(Boolean).join('\n');
}
