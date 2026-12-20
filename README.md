# 同行 · Walking Together

A free Orthodox devotional app for iPhone and Android, built with Expo (React Native).
The same code also runs in a web browser, which is how previews are made.

## What is in this first version

- **Today**: the day on the Old (Julian) calendar with the civil date beside it, the
  fasting season, the Prayer of the Hour for the current canonical hour, the saint of
  the day, the day's readings and a short reflection. Arrows move between days.
- **Sections**: titled "German/Cantonese word – English title". Placeholder lists for now.
- **Calendar**: a month view with civil and Old Calendar dates; tap a day to open it.

## Sources

- Old Testament text: Brenton's English Septuagint (1844), public domain. The app uses
  Psalms and Proverbs, extracted by `scripts/build-brenton.py` from the
  `ctatum20/brenton-septuagint-data` JSON (cleaned of page footers and footnotes).
- Prayers: traditional texts in their common English form (to verify, see below).

## To verify before release

- Season boundaries in `src/calendar.ts` (fasts) against the Moscow Patriarchate calendar.
- Psalms of each hour and the clock windows in `src/hours.ts`.
- Kathisma divisions in `src/readings.ts`.
- Every sample saint date in `src/content.ts` (marked `verify`), and all feast dates.
- Wording of the Trisagion prayers.
- Cantonese and German section words, by native speakers.

## Still to add

- Daily Epistle and Gospel (needs a public-domain New Testament and the lectionary).
- The 100 saints, theology entries, and the themed sections (written separately).
- Icons (public domain, with source and licence recorded).
- App icon and splash screen; App Store and Google Play builds (EAS).

## Running it (for developers)

```bash
npm install
npx expo start        # then scan the QR code with the Expo Go app
npx expo export --platform web --output-dir dist   # web build for previews
```
