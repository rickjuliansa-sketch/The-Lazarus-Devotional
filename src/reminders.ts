// Daily phone reminders, scheduled on the phone itself (local notifications):
// no server and no account needed. Each time the app opens we schedule the next
// 30 days, so every reminder can carry that day's own verse or saint.
// (iOS keeps at most 64 pending reminders; 2 × 30 stays under that.)

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { addDays, dayInfo, todayYMD } from './calendar';
import { pericopeText, readingsForJDN } from './lectionary';
import { saintsFor } from './content';

export type ReminderSettings = {
  verse: { on: boolean; hour: number };
  saint: { on: boolean; hour: number };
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

/** Cancel and re-create the next 30 days of reminders from the settings. */
export async function applySettings(s: ReminderSettings): Promise<void> {
  await saveSettings(s);
  if (!remindersSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!s.verse.on && !s.saint.on) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('daily', {
      name: 'Daily reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const now = Date.now();
  const today = todayYMD();
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const g = addDays(today, i);
    const day = dayInfo(g);
    const at = (hour: number) => new Date(g.y, g.m - 1, g.d, hour, 0, 0);

    if (s.verse.on && at(s.verse.hour).getTime() > now) {
      const v = verseFor(day.jdn);
      if (v) await schedule(v.title, v.body, at(s.verse.hour));
    }
    if (s.saint.on && at(s.saint.hour).getTime() > now) {
      const saint = saintsFor(day.julian.m, day.julian.d)[0];
      if (saint) await schedule(`Today we remember ${saint.name}`, shorten(`${saint.line} Tap to read more.`), at(s.saint.hour));
    }
  }
}

async function schedule(title: string, body: string, date: Date) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'daily' },
  });
}

/** Call once when the app opens, to keep the 30-day window topped up. */
export async function refreshReminders(): Promise<void> {
  if (!remindersSupported) return;
  const s = await loadSettings();
  if (s.verse.on || s.saint.on) await applySettings(s);
}
