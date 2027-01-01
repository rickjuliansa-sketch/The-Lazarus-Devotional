// The written Library content (src/data/library.json, built by scripts/build-library.py).

import data from './data/library.json';

export type Quote = {
  text: string;
  author?: string;
  speaker?: string;
  work?: string;
  reference?: string;
  section?: string;
  translation?: string;
  translator?: string;
  source_url?: string;
};
export type ReadMore = string | { title: string; reference?: string; note?: string };

export type Entry = {
  id: string;
  title: string;
  length?: 'quick' | 'standard' | 'deep';
  theme?: string;
  kind?: string; // 'science' for research-based pieces
  short_answer: string;
  where_it_comes_from: string;
  why_it_matters: string;
  other_traditions?: string;
  quotes?: Quote[];
  prayer_texts?: { title: string; text: string }[];
  read_more?: ReadMore[];
  countries?: { name: string; rank: number; summary: string }[];
  countries_note?: string;
  at_a_glance?: { label: string; value: string }[]; // short facts for a church profile
  compare?: { tradition: string; view: string }[]; // side-by-side views of the traditions
};

export type Guide = { id: string; title: string; theme?: string; intro: string; steps: string[] };
export type TimelineItem = { sort: number; date: string; kind: 'council' | 'father' | 'event'; title: string; summary: string; tradition_note?: string };

export type SectionContent = { section: string; entries: Entry[]; guides?: Guide[]; timeline?: TimelineItem[]; themes?: { key: string; name: string }[] };

export type Saint = {
  id: string;
  name: string;
  title?: string;
  lived?: string;
  era?: string;
  region?: string;
  women?: boolean;
  feasts: { julian?: { month: number; day: number } | string; occasion?: string }[];
  short_answer: string;
  where_it_comes_from: string;
  why_it_matters: string;
  tradition_vs_history?: string;
  quote?: Quote | null;
  read_more?: ReadMore[];
  tags?: string[];
};

const D = data as unknown as { sections: Record<string, SectionContent>; saints: Saint[] };

export function sectionContent(key: string): SectionContent | null {
  return D.sections[key] ?? null;
}

export const SAINTS: Saint[] = D.saints;

export function julianOf(f: Saint['feasts'][number]): { month: number; day: number } | null {
  if (!f.julian) return null;
  if (typeof f.julian === 'string') {
    const m = /^(\d{1,2})-(\d{1,2})$/.exec(f.julian);
    return m ? { month: Number(m[1]), day: Number(m[2]) } : null;
  }
  return f.julian;
}

/** Saints grouped by the month (Julian) of their main feast, in calendar order. */
export function saintsByMonth(): { month: number; saints: Saint[] }[] {
  const keyOf = (s: Saint) => {
    const j = s.feasts.map(julianOf).find(Boolean);
    return j ? j.month * 100 + j.day : 1300;
  };
  const sorted = [...SAINTS].sort((a, b) => keyOf(a) - keyOf(b) || a.name.localeCompare(b.name));
  const groups: { month: number; saints: Saint[] }[] = [];
  for (const s of sorted) {
    const m = Math.floor(keyOf(s) / 100);
    if (!groups.length || groups[groups.length - 1].month !== m) groups.push({ month: m, saints: [] });
    groups[groups.length - 1].saints.push(s);
  }
  return groups;
}

/** Library saints with a feast on this Julian date. */
export function librarySaintsOn(month: number, day: number): { saint: Saint; occasion?: string }[] {
  const out: { saint: Saint; occasion?: string }[] = [];
  for (const s of SAINTS) {
    for (const f of s.feasts ?? []) {
      const j = julianOf(f);
      if (j && j.month === month && j.day === day) out.push({ saint: s, occasion: f.occasion });
    }
  }
  return out;
}

export function readMoreText(r: ReadMore): string {
  if (typeof r === 'string') return r;
  return [r.title, r.reference].filter(Boolean).join(', ') + (r.note ? ` (${r.note})` : '');
}

export function quoteSource(q: Quote): string {
  const who = q.author ?? q.speaker;
  const where = [q.work, q.reference ?? q.section].filter(Boolean).join(', ');
  return [who, where].filter(Boolean).join(' · ');
}

export const LENGTH_LABEL = { quick: 'A short read', standard: 'A few minutes', deep: 'A longer read' } as const;
