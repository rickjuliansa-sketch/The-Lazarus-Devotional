# 同行 · Walking Together

A free Orthodox devotional app for iPhone and Android, built with Expo (React Native).
The same code also runs in a web browser, which is how previews are made.

## What is in the app

- **Today**: the day on the Old (Julian) calendar with the civil date beside it, the season,
  the Prayer of the Hour, the saint of the day, the day's Epistle and Gospel (Russian
  Orthodox lectionary), the Psalter and Proverbs readings, a short reflection.
- **Pray**: the eight canonical hours, the Trisagion prayers, and daily phone reminders
  (verse of the day, saint of the day) scheduled on the phone itself.
- **Library**: the eight sections, titled "German/Cantonese word – English title".
- **Calendar**: a month view with civil and Old Calendar dates; tap a day to open it.

Design spec: `docs/design.md`.

## Sharing Together between two phones

Together → **Share with your partner** links two phones. The prayer bulletin, reading
plans and books (with notes) then update on both phones within seconds; the journal and
names list never leave the phone. One phone taps *Invite my partner* and gets an 8-letter
code (one use, 24 hours); the other taps *I have a code*.

- Engine: `src/sync/sync.ts` (Firebase anonymous sign-in + Cloud Firestore). Each record is
  one document in `spaces/{space}/records`; the newer `updatedAt` wins; deletes leave a
  marker. The app's own copy (`src/store.ts`) still opens offline; offline changes are
  sent when back online. Which lists are shared: `SHARED_KEYS` in `src/store.ts`.
- Security: `firestore.rules` (a space has at most two members; only members can read
  or write it; joining needs a valid invite code; codes can't be listed).
- Switching it on: create a Firebase project, enable Anonymous sign-in, create a
  Firestore database, publish `firestore.rules`, register a web app and paste its
  `firebaseConfig` into `src/sync/config.ts`. Until then the app keeps everything on the
  phone and the Share page says sharing isn't switched on.
- Testing locally: the Firebase emulators (`firebase emulators:start --only firestore,auth`)
  with `connectAuthEmulator` / `connectFirestoreEmulator` added in `firebase()` in `sync.ts`.

## Sources and licences

- Old Testament: the Modern Brenton English Septuagint (CC0): Brenton's 1844
  translation as updated by Adam Boyd, with the archaic thee/thou forms removed,
  from `curran-gehring/modern-brenton-septuagint` (`data/output/verses.tsv`).
  Convert it with `scripts/convert-modern-brenton.py <verses.tsv> <out.json>`, then
  feed that JSON to `scripts/build-brenton.py` and `scripts/build-lectionary.py`.
- New Testament: World English Bible, public domain, from `TehShrike/world-english-bible`.
- Lectionary tables and rules: ported from orthocal-python by Brian Glass (MIT licence),
  https://github.com/brianglass/orthocal-python (`scripts/build-lectionary.py`,
  `src/lectionary.ts`). Slavic tradition, Julian calendar.
- Fonts: Cormorant Garamond, EB Garamond, Cinzel (SIL Open Font Licence).
- Liturgical facts (hours, kathismata, seasons, sample feast dates) were checked
  2026-12-20 against azbyka.ru, holytrinityorthodox.com, oca.org and orthodoxwiki.org.

## Still to add

- The 100 saints, theology entries and the themed sections (written separately).
- Icons (public domain, with source and licence recorded).
- App icon and splash screen; App Store and Google Play builds (EAS).

## Running it (for developers)

```bash
npm install
npx expo start        # then scan the QR code with the Expo Go app
npx expo export --platform web --output-dir dist   # web build
python3 scripts/prepare-preview.py dist preview     # flatten it for the hosted preview
```
