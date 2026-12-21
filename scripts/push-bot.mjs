// The free reminder sender for the web app (run by .github/workflows/reminders.yml
// about every 30 minutes). Each phone that turned on reminders keeps its next
// reminders and its push address in pushQueue/{its sign-in id} (src/push.ts).
// This signs in as the fixed sender account, sends everything due between the
// last run and 15 minutes from now, and records how far it has sent.
//
// Needs the GitHub secret REMINDER_SENDER: {"refreshToken": "...", "vapidPublic": "...", "vapidPrivate": "..."}
// Run by hand: REMINDER_SENDER='…' node scripts/push-bot.mjs   (npm i web-push first)

import webpush from 'web-push';

const API_KEY = process.env.FIREBASE_API_KEY ?? 'AIzaSyBKOZbWgnZIQpMIEZvzL1CI0u78G204Mng';
const PROJECT = process.env.FIREBASE_PROJECT ?? 'walking-together-950f3';
const TOKEN_URL = process.env.TOKEN_URL ?? `https://securetoken.googleapis.com/v1/token?key=${API_KEY}`;
const DB = process.env.FIRESTORE_URL ?? `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const ROOT = DB.slice(0, DB.indexOf('/projects/') + 1); // …/v1/
const AHEAD_MS = 15 * 60_000; // send up to 15 minutes early, since runs are ~30 minutes apart
const TOO_LATE_MS = 3 * 3600_000; // after a long gap, skip reminders more than 3 hours old

const raw = process.env.REMINDER_SENDER;
if (!raw) {
  console.log('No REMINDER_SENDER secret yet: nothing to do.');
  process.exit(0);
}
const secret = JSON.parse(raw);
webpush.setVapidDetails('https://rickjuliansa-sketch.github.io/The-Lazarus-Devotional/', secret.vapidPublic, secret.vapidPrivate);

async function idToken() {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: secret.refreshToken }),
  });
  if (!res.ok) throw new Error(`Sign-in failed: ${res.status} ${await res.text()}`);
  return (await res.json()).id_token;
}

/** Firestore REST value → plain JS. */
function plain(v) {
  if (!v) return undefined;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(plain);
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, plain(x)]));
  return undefined;
}

async function main() {
  const token = await idToken();
  const auth = { Authorization: `Bearer ${token}` };
  const now = Date.now();
  let sent = 0;
  let pageToken = '';
  do {
    const res = await fetch(`${DB}/pushQueue?pageSize=100${pageToken ? `&pageToken=${pageToken}` : ''}`, { headers: auth });
    if (!res.ok) throw new Error(`Reading the queue failed: ${res.status} ${await res.text()}`);
    const page = await res.json();
    pageToken = page.nextPageToken ?? '';
    for (const d of page.documents ?? []) {
      const f = Object.fromEntries(Object.entries(d.fields ?? {}).map(([k, v]) => [k, plain(v)]));
      if (f.gone || !f.sub) continue;
      const from = typeof f.sentUntil === 'number' ? f.sentUntil : now - AHEAD_MS;
      const until = now + AHEAD_MS;
      const due = (f.items ?? []).filter((x) => x.at > from && x.at <= until && x.at > now - TOO_LATE_MS).sort((a, b) => a.at - b.at);
      let gone = false;
      let upTo = until;
      for (const item of due) {
        try {
          await webpush.sendNotification(JSON.parse(f.sub), JSON.stringify({ title: item.title, body: item.body, tag: String(item.at) }), { TTL: 3600, urgency: 'high' });
          sent++;
        } catch (e) {
          if (e.statusCode === 404 || e.statusCode === 410) { gone = true; break; } // the phone turned notifications off
          console.log(`Push failed (${e.statusCode ?? e.message}): will try again next run`);
          upTo = item.at - 1;
          break;
        }
      }
      const mask = 'updateMask.fieldPaths=sentUntil&updateMask.fieldPaths=gone';
      const body = { fields: { sentUntil: { integerValue: String(upTo) }, gone: { booleanValue: gone } } };
      const up = await fetch(`${ROOT}${d.name}?${mask}`, { method: 'PATCH', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!up.ok) console.log(`Could not record progress: ${up.status}`);
    }
  } while (pageToken);
  console.log(`Sent ${sent} reminder(s).`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
