// Daily phone reminders, scheduled on the phone itself (local notifications):
// no server and no account needed. Each time the app opens we schedule the next
// 30 days, so every reminder can carry that day's own verse or saint.
// Our calendar's event reminders and "remember this?" reminders for logged
// dates are scheduled here too, nearest first. (iOS keeps at most 64 pending
// reminders, so we schedule the soonest 60.)

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { addDays, dayInfo, todayYMD } from './calendar';
import { pericopeText, readingsForJDN } from './lectionary';
import { saintsFor } from './content';
import { load, KEYS } from './store';
import { loadAllEvents, Memory } from './our-calendar/data';
import { reminderAt, remindsMe, showTime, startsBetween } from './our-calendar/model';
import { memoryReminders } from './our-calendar/memories-due';
import { momentMinute } from './our-calendar/moment-time';

export type ReminderSettings = {
  verse: { on: boolean; hour: number };
  saint: { on: boolean; hour: number };
  /** A nudge at a surprise time each day for the shared photo moment. */
  moment?: { on: boolean };
};

export const DEFAULT_SETTINGS: ReminderSettings = {
  verse: { on: false, hour: 7 },
  saint: { on: false, hour: 19 },
};

export const VERSE_HOURS = [6, 7, 8, 9];
export const SAINT_HOURS = [12, 18, 19, 20];

const KEY = 'reminders.v1';
const DAYS_AHEAD = 30;

export const remindersSupported = Platform.OS === 'ios' || Platform.OS === 'android';

if (remindersSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function loadSettings(): Promise<ReminderSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // fall through to defaults
  }
  return DEFAULT_SETTINGS;
}

async function saveSettings(s: ReminderSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // not fatal: reminders are still scheduled for this session
  }
}

/** Ask for permission (only when the person turns a reminder on). */
export async function ensurePermission(): Promise<boolean> {
  if (!remindersSupported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

function shorten(text: string, max = 160): string {
  return text.length <= max ? text : text.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

/** The verse reminder for a day: the opening of that day's Gospel (or Epistle). */
function verseFor(jdn: number): { title: string; body: string } | null {
  const readings = readingsForJDN(jdn);
  const r = readings.find((x) => x.kind === 'Gospel') ?? readings[0];
  if (!r) return null;
  const first = pericopeText(r.pericope)[0];
  if (!first) return null;
  return { title: `Today’s ${r.kind.toLowerCase()} · ${r.display}`, body: shorten(first[2]) };
}

export type Planned = { title: string; body: string; date: Date; channel: string };
const MAX_PENDING = 60;

/** Cancel and re-create the next 30 days of reminders from the settings. */
export async function applySettings(s: ReminderSettings): Promise<void> {
  await saveSettings(s);
  await rescheduleAll(s);
}

async function rescheduleAll(s: ReminderSettings): Promise<void> {
  if (!remindersSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const planned = await planReminders(s);
  if (!planned.length) return;
  if (!(await Notifications.getPermissionsAsync()).granted) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('daily', { name: 'Daily reminders', importance: Notifications.AndroidImportance.DEFAULT });
    await Notifications.setNotificationChannelAsync('calendar', { name: 'Our calendar', importance: Notifications.AndroidImportance.HIGH });
  }
  for (const p of planned.slice(0, MAX_PENDING)) await schedule(p.title, p.body, p.date, p.channel);
}

/** Every reminder for the next 30 days, soonest first (also sent to the web-push sender, src/push.ts). */
export async function planReminders(s: ReminderSettings): Promise<Planned[]> {
  const planned: Planned[] = [...dailyReminders(s), ...(await calendarReminders()), ...(await memoryNotes())];
  return planned.sort((a, b) => a.date.getTime() - b.date.getTime());
}

function dailyReminders(s: ReminderSettings): Planned[] {
  const out: Planned[] = [];
  const now = Date.now();
  const today = todayYMD();
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const g = addDays(today, i);
    const day = dayInfo(g);
    const at = (hour: number) => new Date(g.y, g.m - 1, g.d, hour, 0, 0);

    if (s.verse.on && at(s.verse.hour).getTime() > now) {
      const v = verseFor(day.jdn);
      if (v) out.push({ ...v, date: at(s.verse.hour), channel: 'daily' });
    }
    if (s.saint.on && at(s.saint.hour).getTime() > now) {
      const saint = saintsFor(day.julian.m, day.julian.d)[0];
      if (saint) out.push({ title: `Today we remember ${saint.name}`, body: shorten(`${saint.line} Tap to read more.`), date: at(s.saint.hour), channel: 'daily' });
    }
    if (s.moment?.on) {
      const min = momentMinute(iso(g));
      const when = new Date(g.y, g.m - 1, g.d, 0, min, 0);
      if (when.getTime() > now) out.push({ title: 'Time for today’s moment', body: 'Take a photo of what is in front of you, right now.', date: when, channel: 'calendar' });
    }
  }
  return out;
}

const iso = (g: { y: number; m: number; d: number }) => `${g.y}-${String(g.m).padStart(2, '0')}-${String(g.d).padStart(2, '0')}`;

/** Reminders for the events in Our calendar over the next 30 days (and a week more, for early reminders). */
async function calendarReminders(): Promise<Planned[]> {
  const events = await loadAllEvents();
  const me = (await load<{ me?: string }>(KEYS.sharing, {})).me ?? null;
  const out: Planned[] = [];
  const now = Date.now();
  const horizon = now + DAYS_AHEAD * 86_400_000;
  const today = todayYMD();
  const from = iso(today);
  const to = iso(addDays(today, DAYS_AHEAD + 8));
  for (const ev of events) {
    if (!remindsMe(ev, me)) continue;
    for (const start of startsBetween(ev, from, to)) {
      for (const min of ev.remind) {
        const at = reminderAt(ev, start, min);
        const t = at.getTime();
        if (t <= now || t > horizon) continue;
        const when = ev.allDay ? (min <= 0 ? 'Today' : min < 1440 ? 'Tomorrow' : 'Coming up') : min === 0 ? 'Now' : `At ${showTime(ev.start)}`;
        out.push({ title: ev.title, body: `${when}${ev.place ? ` · ${ev.place}` : ''}`, date: at, channel: 'calendar' });
      }
    }
  }
  return out;
}

/** "Remember this?" notes for logged dates, at 9 am on the day. */
async function memoryNotes(): Promise<Planned[]> {
  const memories = await load<Memory[]>(KEYS.memories, []);
  const out: Planned[] = [];
  const now = Date.now();
  const today = todayYMD();
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const g = addDays(today, i);
    const at = new Date(g.y, g.m - 1, g.d, 9, 0, 0);
    if (at.getTime() <= now) continue;
    for (const due of memoryReminders(memories, iso(g)).slice(0, 1)) {
      out.push({ title: `Remember this? ${due.ago}`, body: shorten(due.memory.title), date: at, channel: 'calendar' });
    }
  }
  return out;
}

async function schedule(title: string, body: string, date: Date, channelId: string) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId },
  });
}

/** Call once when the app opens, to keep the 30-day window topped up. */
export async function refreshReminders(): Promise<void> {
  if (!remindersSupported) return;
  await rescheduleAll(await loadSettings());
}
