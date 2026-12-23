// Phone reminders for the web app (added to the home screen).
//
// A web app cannot wake itself up, so it can't schedule its own reminders.
// Instead the app works out the next 30 days of reminders (the same list the
// phone-store app schedules, src/reminders.ts) and keeps it, with this phone's
// push address, in a private document in the online space. A free GitHub job
// (.github/workflows/reminders.yml, scripts/push-bot.mjs) runs about every 30
// minutes and sends whatever is due, so a reminder can come up to ~15 minutes
// early or late.
//
// iPhone: works from iOS 16.4 once the app is added to the home screen.

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadSettings, planReminders } from './reminders';
import { deletePushQueue, savePushQueue } from './sync/sync';
import { FIREBASE_CONFIG } from './sync/config';

/** The sender's public key (not a secret; its private half is a GitHub secret). */
export const VAPID_PUBLIC_KEY = 'BDD4A_IJl0LHIsgZqlgXjB7qihYJz0xqdwjypDqKGyfQFzhIGUzswxua8R0XIjqIn8NS8CHwYvrChL73fC7C1io';

const KEY = 'wt:web-push';

type Saved = { on: boolean; sub?: string };

const isWeb = Platform.OS === 'web' && typeof window !== 'undefined';

/** Can this browser get notifications at all? */
export function pushAvailable(): boolean {
  return isWeb && !!FIREBASE_CONFIG && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

/** iPhone and iPad only allow notifications for apps added to the home screen. */
export function needsHomeScreen(): boolean {
  if (!isWeb) return false;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

export async function pushIsOn(): Promise<boolean> {
  if (!pushAvailable()) return false;
  const s = await saved();
  return s.on && Notification.permission === 'granted';
}

async function saved(): Promise<Saved> {
  try {
    return JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{"on":false}');
  } catch {
    return { on: false };
  }
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export type PushResult = 'on' | 'denied' | 'home-screen' | 'unavailable' | 'failed';

/** Ask for permission and register this phone (call from a tap). */
export async function turnOnPush(): Promise<PushResult> {
  if (needsHomeScreen()) return 'home-screen';
  if (!pushAvailable()) return 'unavailable';
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return 'denied';
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }));
    await AsyncStorage.setItem(KEY, JSON.stringify({ on: true, sub: JSON.stringify(sub) }));
    await sendSchedule();
    return 'on';
  } catch {
    return 'failed';
  }
}

export async function turnOffPush(): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify({ on: false }));
  await deletePushQueue().catch(() => {});
  try {
    const reg = await navigator.serviceWorker.ready;
    await (await reg.pushManager.getSubscription())?.unsubscribe();
  } catch {
    // already gone
  }
}

/** Send the next 30 days of reminders to the sender. Call on open and after changes. */
export async function sendSchedule(): Promise<void> {
  if (!(await pushIsOn())) return;
  const s = await saved();
  let sub = s.sub;
  try {
    // The browser may have renewed the push address.
    const reg = await navigator.serviceWorker.ready;
    const live = await reg.pushManager.getSubscription();
    if (live) sub = JSON.stringify(live);
  } catch {
    // keep the saved one
  }
  if (!sub) return;
  const planned = await planReminders(await loadSettings());
  const items = planned.slice(0, 200).map((p) => ({ at: p.date.getTime(), title: p.title.slice(0, 120), body: p.body.slice(0, 240) }));
  await savePushQueue({ sub, items });
}
