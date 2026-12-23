// Calendar files (.ics): the format Apple Calendar, Google Calendar and Outlook
// all read and write.
//
// - Export: "Add to my phone's calendar" makes a file with the event(s) and
//   their reminders; the phone's own calendar then reminds you, reliably, even
//   when this app is closed.
// - Import: a file exported from Google or Apple Calendar is copied in once
//   (it is a copy, not a live link).

import { CalEvent, isoFromDayNo, dayNo, parseISO, Repeat, weekdayOf } from './model';

/* ------------------------------ Export ------------------------------ */

const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

function esc(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Lines longer than 75 characters are folded, as the format asks. */
function fold(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    parts.push(rest.slice(0, 74));
    rest = rest.slice(74);
  }
  parts.push(rest);
  return parts.join('\r\n ');
}

const compact = (iso: string) => iso.replace(/-/g, '');
const hm = (hhmm: string | undefined) => (hhmm ?? '00:00').replace(':', '') + '00';

function utcStamp(d = new Date()): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function duration(min: number): string {
  const neg = min < 0;
  let m = Math.abs(min);
  const d = Math.floor(m / 1440);
  m -= d * 1440;
  const h = Math.floor(m / 60);
  m -= h * 60;
  let out = 'P';
  if (d) out += `${d}D`;
  if (h || m || !d) out += 'T' + (h ? `${h}H` : '') + (m || (!h && !d) ? `${m}M` : '');
  return (neg ? '' : '-') + out; // a reminder before the start is a negative offset
}

function rrule(ev: CalEvent): string | null {
  const until = ev.until ? `;UNTIL=${compact(ev.until)}${ev.allDay ? '' : 'T235959'}` : '';
  const days = (ev.weekdays?.length ? ev.weekdays : [weekdayOf(ev.date)]).map((d) => DAYS[d]).join(',');
  switch (ev.repeat) {
    case 'daily': return `RRULE:FREQ=DAILY${until}`;
    case 'weekly': return `RRULE:FREQ=WEEKLY;BYDAY=${days}${until}`;
    case 'fortnightly': return `RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=${days}${until}`;
    case 'monthly': return `RRULE:FREQ=MONTHLY${until}`;
    case 'yearly': return `RRULE:FREQ=YEARLY${until}`;
    default: return null;
  }
}

function vevent(ev: CalEvent): string[] {
  const lines = ['BEGIN:VEVENT', `UID:${ev.id}@walking-together`, `DTSTAMP:${utcStamp()}`, `SUMMARY:${esc(ev.title)}`];
  if (ev.allDay) {
    lines.push(`DTSTART;VALUE=DATE:${compact(ev.date)}`);
    lines.push(`DTEND;VALUE=DATE:${compact(isoFromDayNo(dayNo(ev.date) + Math.max(1, ev.days ?? 1)))}`);
  } else {
    // Local "floating" times: 7 pm stays 7 pm on the phone.
    lines.push(`DTSTART:${compact(ev.date)}T${hm(ev.start)}`);
    if (ev.end) {
      const endDay = ev.end <= (ev.start ?? '') ? isoFromDayNo(dayNo(ev.date) + 1) : ev.date; // past midnight
      lines.push(`DTEND:${compact(endDay)}T${hm(ev.end)}`);
    } else lines.push('DURATION:PT1H');
  }
  const rule = rrule(ev);
  if (rule) lines.push(rule);
  for (const s of ev.skip ?? []) lines.push(ev.allDay ? `EXDATE;VALUE=DATE:${compact(s)}` : `EXDATE:${compact(s)}T${hm(ev.start)}`);
  if (ev.place) lines.push(`LOCATION:${esc(ev.place)}`);
  if (ev.notes) lines.push(`DESCRIPTION:${esc(ev.notes)}`);
  for (const min of ev.remind ?? []) {
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(ev.title)}`, `TRIGGER:${duration(min)}`, 'END:VALARM');
  }
  lines.push('END:VEVENT');
  return lines;
}

export function toICS(events: CalEvent[]): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Walking Together//Our calendar//EN', 'CALSCALE:GREGORIAN'];
  for (const ev of events) lines.push(...vevent(ev));
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/* ------------------------------ Import ------------------------------ */

export type Imported = Omit<CalEvent, 'id' | 'updatedAt' | 'by' | 'whose' | 'visibility' | 'remindFor'>;

function unescape(text: string): string {
  return text.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
}

type Prop = { name: string; params: Record<string, string>; value: string };

function parseLine(line: string): Prop | null {
  const colon = line.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  if (colon < 0) return null;
  const [name, ...params] = line.slice(0, colon).split(';');
  const p: Record<string, string> = {};
  for (const x of params) {
    const [k, v] = x.split('=');
    if (k) p[k.toUpperCase()] = (v ?? '').replace(/"/g, '');
  }
  return { name: name.toUpperCase(), params: p, value: line.slice(colon + 1) };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** A DATE or DATE-TIME value → local day and time. UTC ("Z") times are moved to this phone's time zone. */
function readWhen(p: Prop): { date: string; time?: string } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(p.value.trim());
  if (!m) return null;
  if (!m[4]) return { date: `${m[1]}-${m[2]}-${m[3]}` };
  if (m[7]) {
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
    return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
  }
  return { date: `${m[1]}-${m[2]}-${m[3]}`, time: `${m[4]}:${m[5]}` };
}

/** "-PT30M" → 30 (minutes before). */
function readTrigger(v: string): number | null {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(v.trim());
  if (!m) return null;
  const min = (+(m[2] ?? 0)) * 10080 + (+(m[3] ?? 0)) * 1440 + (+(m[4] ?? 0)) * 60 + (+(m[5] ?? 0));
  return m[1] === '+' ? -min : min;
}

export type ImportResult = { events: (Imported & { importUid: string })[]; skippedOld: number; simplified: number };

/**
 * Read a calendar file. Past one-off events (more than `keepDays` ago) and
 * finished repeating ones are left out, so years of history do not flood in.
 */
export function fromICS(text: string, today: string, keepDays = 31): ImportResult {
  const raw = text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
  const out: ImportResult = { events: [], skippedOld: 0, simplified: 0 };
  let cur: Prop[] | null = null;
  let alarms: number[] = [];
  let inAlarm = false;
  const cutoff = dayNo(today) - keepDays;

  for (const line of raw) {
    if (/^BEGIN:VEVENT/i.test(line)) { cur = []; alarms = []; continue; }
    if (/^BEGIN:VALARM/i.test(line)) { inAlarm = true; continue; }
    if (/^END:VALARM/i.test(line)) { inAlarm = false; continue; }
    if (!cur) continue;
    if (/^END:VEVENT/i.test(line)) {
      const ev = build(cur, alarms, out);
      cur = null;
      if (!ev) continue;
      const lastDay = ev.repeat === 'none' ? dayNo(ev.date) + (ev.days ?? 1) - 1 : ev.until ? dayNo(ev.until) : Infinity;
      if (lastDay < cutoff) { out.skippedOld++; continue; }
      out.events.push(ev);
      continue;
    }
    const p = parseLine(line);
    if (!p) continue;
    if (inAlarm) {
      if (p.name === 'TRIGGER' && !p.params.VALUE) {
        const min = readTrigger(p.value);
        if (min != null && !alarms.includes(min)) alarms.push(min);
      }
      continue;
    }
    cur.push(p);
  }
  return out;
}

function build(props: Prop[], alarms: number[], stats: ImportResult): (Imported & { importUid: string }) | null {
  const get = (n: string) => props.find((p) => p.name === n);
  const startP = get('DTSTART');
  if (!startP) return null;
  if (get('RECURRENCE-ID')) return null; // a changed single day of a series: kept as part of the series
  if (/^CANCELLED$/i.test(get('STATUS')?.value ?? '')) return null;
  const start = readWhen(startP);
  if (!start) return null;
  const allDay = !start.time;
  const endP = get('DTEND');
  const end = endP ? readWhen(endP) : null;
  let days = 1;
  if (allDay && end) days = Math.max(1, dayNo(end.date) - dayNo(start.date));

  let repeat: Repeat = 'none';
  let weekdays: number[] | undefined;
  let until: string | undefined;
  const r = get('RRULE');
  if (r) {
    const parts = Object.fromEntries(r.value.split(';').map((x) => x.split('=') as [string, string]));
    const interval = Number(parts.INTERVAL ?? 1);
    const freq = parts.FREQ;
    if (freq === 'DAILY' && interval === 1) repeat = 'daily';
    else if (freq === 'WEEKLY' && (interval === 1 || interval === 2)) repeat = interval === 2 ? 'fortnightly' : 'weekly';
    else if (freq === 'MONTHLY' && interval === 1 && !parts.BYDAY) repeat = 'monthly';
    else if (freq === 'YEARLY' && interval === 1) repeat = 'yearly';
    else stats.simplified++; // unusual patterns come in as a single event
    if (repeat === 'weekly' || repeat === 'fortnightly') {
      const byday = (parts.BYDAY ?? '').split(',').map((d) => DAYS.indexOf(d.replace(/^[+-]?\d+/, ''))).filter((d) => d >= 0);
      weekdays = byday.length ? byday : undefined;
    }
    if (repeat !== 'none' && parts.UNTIL) {
      const u = readWhen({ name: 'UNTIL', params: {}, value: parts.UNTIL });
      if (u) until = u.date;
    }
    if (repeat !== 'none' && parts.COUNT && !until) until = untilFromCount(start.date, repeat, Number(parts.COUNT), weekdays?.length ?? 1);
  }
  const skip: string[] = [];
  for (const p of props.filter((x) => x.name === 'EXDATE')) {
    for (const v of p.value.split(',')) {
      const w = readWhen({ ...p, value: v });
      if (w) skip.push(w.date);
    }
  }
  const title = unescape(get('SUMMARY')?.value ?? '').trim() || 'Untitled';
  const remind = alarms.filter((m) => m >= -1440 && m <= 40320).slice(0, 3);
  const uid = get('UID')?.value ?? `${title}|${start.date}|${start.time ?? ''}`;
  return {
    title: title.slice(0, 120),
    kind: 'event',
    category: 'other',
    color: 'lapis',
    date: start.date,
    allDay,
    start: start.time,
    end: !allDay && end?.time ? end.time : undefined,
    days: allDay && days > 1 ? days : undefined,
    repeat,
    weekdays,
    until,
    skip: skip.length ? skip : undefined,
    remind,
    place: unescape(get('LOCATION')?.value ?? '').trim().slice(0, 200) || undefined,
    notes: unescape(get('DESCRIPTION')?.value ?? '').trim().slice(0, 2000) || undefined,
    importUid: uid,
  };
}

/** A rough last day for "repeat N times". */
function untilFromCount(date: string, repeat: Repeat, count: number, perWeek: number): string {
  const n = dayNo(date);
  const { y, m, d } = parseISO(date);
  switch (repeat) {
    case 'daily': return isoFromDayNo(n + count - 1);
    case 'weekly': return isoFromDayNo(n + Math.ceil(count / perWeek) * 7 - 1);
    case 'fortnightly': return isoFromDayNo(n + Math.ceil(count / perWeek) * 14 - 1);
    case 'monthly': { const dt = new Date(Date.UTC(y, m - 1 + count - 1, d)); return isoFromDayNo(Math.round(dt.getTime() / 86_400_000)); }
    case 'yearly': return `${y + count - 1}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    default: return date;
  }
}
