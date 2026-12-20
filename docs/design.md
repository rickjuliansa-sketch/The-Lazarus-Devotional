# Design spec: 同行 · Walking Together

The aim is for the app to feel ancient, wise and holy, like a church at Vespers: calm, uncluttered and easy to use. The theme is **Candlelit night**, the only theme (there is no switcher). Grounds are a warm near-black umber, accents a deep wine red, headings and ornaments a beeswax gold that softly glows, and body text a candle-cream. It is easy on the eyes at night. Small gold line drawings of plants follow the Church year. All ornament is drawn in code as simple vectors. There are no raster images and no copyrighted art.

## Palette (`src/theme.ts`)

| Token | Hex | Use |
|---|---|---|
| `night` | `#15100C` | Page ground (warm near-black umber) |
| `panel` | `#1F1712` | The one framed panel (Prayer of the Hour), quote blocks, pressed rows |
| `chrome` | `#0E0A08` | Header and tab bar, a shade darker than the page |
| `chromeSoft` | `#241A13` | Pressed state on chrome |
| `wine` | `#6E1A22` | Deep oxblood fills: the red Paschal egg, the selected reminder chip. Never text |
| `wineGlow` | `#5A1A1C` | The red heart of the candle glow (gradient only) |
| `gold` | `#B8913F` | Gold hairlines, rules, ornaments, season motifs, chevrons |
| `goldText` | `#D2AE5C` | Small gold text: verse numbers, numerals, Epistle label, quote credits, passage headings |
| `goldBright` | `#E9CB7E` | Headings that glow: date, titles, page titles, brand, active tab, Church Father quotes |
| `goldLeaf` | `#3A2C18` | Dark gold-leaf ground for today's cell in the calendar |
| `ember` | `#E0806A` | Candle-lit cinnabar: labels, links, rubrics, Gospel label, closing prayer, current hour |
| `cream` | `#E8DCC4` | Body and scripture text |
| `creamSoft` | `#BEAE94` | Secondary text, italic notes |
| `rule` | `#3D3022` | Hairlines between rows (decoration, not text) |
| `onChrome` | `#A39276` | Inactive tab labels |
| `lapisLight` | `#8FA8D6` | "Events" in the history timeline (councils use `ember`, Fathers `goldText`) |

`glow` (in `theme.ts`) is a faint gold text shadow (28% `goldBright`, radius 14) on display headings and the brand. There is no neon and there are no box shadows.

### Contrast (WCAG 2.1, computed)

AA needs 4.5:1 for body text and 3:1 for large text (24px+, or 19px+ bold).

| Text | on `night` | on `panel` | on `chrome` | on `goldLeaf` | on `wine` |
|---|---|---|---|---|---|
| `cream` (body, scripture) | 13.9 | 13.0 | 14.5 | 10.0 | 8.4 |
| `creamSoft` (secondary) | 8.7 | 8.1 | 9.1 | 6.2 | – |
| `goldBright` (headings) | 12.0 | 11.2 | 12.5 | 8.6 | 7.3 (selected chip) |
| `goldText` (small gold) | 9.0 | 8.4 | 9.3 | 6.4 | – |
| `gold` (chevrons, ornaments) | 6.4 | 6.0 | 6.7 | 4.6 | – |
| `ember` (labels, links) | 6.7 | 6.3 | 7.0 | 4.8 (calendar Old Calendar numbers) | – |
| `onChrome` (inactive tabs) | – | – | 6.5 | – | – |
| `lapisLight` (timeline) | 7.9 | – | – | – | – |

The candle glow only lightens grounds very slightly, so these ratios hold inside the glow. Every text pair passes AA for body text; most pass AAA (7:1).

### Season accent (display only)

A small accent taken from `day.season` colours the season line, the cross beside it and the date rule. It is a quiet design touch, not a statement of vestment rubrics, since parishes vary. The colours are lightened so they read on the dark ground.

| Season | Accent | on `night` |
|---|---|---|
| Great Lent, Holy Week | violet `#B596C4` | 7.3 |
| Pascha, Bright Week, Paschal season, Ascension | ember red `#E0806A` | 6.7 |
| Lazarus Saturday, Palm Sunday, Pentecost | green `#9DBB7E` | 8.9 |
| Dormition Fast, Theophany Eve | blue `#8FA8D6` | 7.9 |
| Nativity Fast, Apostles' Fast | deep red `#D06A5E` | 5.3 |
| Nativity season, ordinary days | gold `#D2AE5C` | 9.0 |

## Typography

All fonts are open-licensed (SIL OFL) Google Fonts, bundled from npm through `@expo-google-fonts`.

| Role | Font | Size / line height |
|---|---|---|
| Display (date, page titles) | Cormorant Garamond SemiBold | 34/40, 30/36 |
| Titles (hour, saint, section word) | Cormorant Garamond SemiBold | 26/32 |
| Small titles (labels) | Cinzel SemiBold, letter-spacing 2 | 12–13 |
| Body | EB Garamond Regular | 17/26 |
| Scripture | EB Garamond Regular | 18/29 |
| Italic notes and links | EB Garamond Italic | 15–17 |

Chinese characters fall back to the system CJK font. The app shows the dark chrome colour until the fonts have loaded.

## Ornaments (`src/ornaments.tsx`)

- **OrthodoxCross**: three-bar cross with a slanted footrest.
- **Rule**: thin double gold line with a small cross or diamond in the centre. It separates the stations of the Today path.
- **Halo**: a gold arc above the saint's name.
- **Corners**: small gold corner brackets on the framed panel.
- **CandleGlow**: a soft radial gradient (warm gold at the centre, fading through wine to nothing), behind the Prayer of the Hour panel and the Today date heading. Uses react-native-svg `RadialGradient`, so it works on phones and the web.
- **SeasonMotif**: a small original gold line drawing (64×64 viewBox, shown at 60px on Today above the date and at 44px, 70% opacity, at the top of Pray). `motifFor(day)` picks it from `day.season`, then the feast, then the Old Calendar month. Each drawing has an accessibility label.
- **Tab icons**: cross (Today), candle (Pray), two candles (Together), book (Library), calendar.

### Season motifs (Russian Orthodox custom)

| When (Old Calendar) | Motif |
|---|---|
| Nativity Fast, Nativity season (to 4 Jan) | Fir sprig beneath the star of Bethlehem |
| Theophany Eve and Theophany (5–6 Jan) | Dove descending over the waters of the Jordan |
| Other winter days (Dec–Feb) | Fir sprig |
| Great Lent | Bare branch with first buds |
| Lazarus Saturday, Palm Sunday | Pussy-willow branch (Russians carry willow instead of palms) |
| Holy Week | Oil lamp ("Behold, the Bridegroom comes") |
| Pascha, Bright Week, Paschal season | Blossoming branch and a red Paschal egg |
| Ascension | Rays of light rising above the clouds |
| Pentecost (Trinity Day) and its week | Birch branch and fresh grass (churches are decked with birch and grass) |
| Apostles' Fast, other summer days (Jun–Aug) | Ears of wheat |
| Transfiguration (6 Aug) | Apples and grapes (fruit is blessed that day) |
| Dormition Fast, Dormition (1–15 Aug) | Wildflowers and herbs (blessed at the Dormition) |
| Elevation of the Cross (14 Sept) | Sprigs of basil around the Cross |
| Other autumn days (Sept–Nov) | Falling leaves |
| Otherwise (spring ordinary days) | Olive sprig |

## Components

- `Station`: an unboxed block with a Cinzel label, a Cormorant title and body text.
- `Panel`: the single framed panel (warm dark `panel` ground, candle glow, gold double border and corners), used for the Prayer of the Hour.
- `Reveal`: a gentle, italic ember-red "Read …" affordance (44pt tall) that expands hidden text.
- `Passage`: scripture with gold verse numbers, collapsed to a few verses behind `Reveal`.
- `DailyEpistleGospel({ day })`: a separate block for the daily Epistle and Gospel, to be replaced by the lectionary component.
- `BackButton`: a clear "‹ Library" control, 44pt high, at the top of inner pages.

## Navigation map

Bottom tab bar on `chrome` with a gold hairline above, with five labelled tabs (active: `goldBright` with a small gold bar; inactive: `onChrome`):

```
Today ──── one flowing path for the chosen day (‹ › to move day, "Return to today");
           tap the date → Calendar; during a fast, a Journey station follows the Prayer of the Hour
Pray ───── The hours · The Jesus Prayer (rope + quiet timer) · Before sleep (Small Compline) · The names · Daily reminders
           (Jesus Prayer and Before sleep fill the screen: no header or tabs; Before sleep uses the darker `chrome` ground)
Together ─ Prayer bulletin · Reading together (Bible reading plans) · Journal   (all kept on the device, src/store.ts)
Library ── eight sections, "Word – English title" ── section page (‹ Library back)
           Journeys through the seasons: Nativity Fast, Great Lent, Holy Week ── day list ── day
Calendar ─ month grid (civil + Old Calendar) ── tap a day → Today for that day
```

On the web: `?tab=today|pray|together|library|calendar` (`?tab=sections` still opens Library), `&page=hours|rope|sleep|names` (Pray), `&page=bulletin|reading|journal` (Together), `&section=<key>` or `&journey=nativity-fast|great-lent|holy-week` (Library).

"Listen" (expo-speech, rate 0.9) reads aloud the Epistle and Gospel, the psalm of the hour, journey days, Before sleep and saint lives. One reader at a time; it stops when the page changes.

## Today flow (top to bottom, like an order of service)

1. **Date heading**: the season motif, weekday (Cinzel), the Old Calendar date large, the civil date in italic, the season in its accent colour, and a double rule.
2. **Prayer of the Hour** (the only framed panel): the hour's name, time and theme, its featured psalm (first verses, "Read the whole psalm") and the opening prayers behind a reveal.
3. **Commemorated today**: halo ornament, the saint's name and one line.
4. **The readings**: the kathisma (first psalm shown, the rest behind a reveal), Proverbs, then the `DailyEpistleGospel` block.
5. **Reflection**: the weekday theme.
6. **Closing**: a cross and "Through the prayers of our holy fathers…". Text source notes appear in small type at the very end.

## Principles

- One framed panel per screen at most, with breathing space instead of boxes.
- No grey microcopy in the main flow. Notes are short italics at the end of a station.
- Tap targets are at least 44pt. Body text is at least 17px and scripture 18px.
- Motion is limited to a 180ms fade between tabs. The candle glow is still, not flickering.
- The status bar uses light content (`StatusBar style="light"`), and app.json sets `userInterfaceStyle: "dark"` and the `#15100C` ground for the Android adaptive icon and the web background.
- Reminders (phone notifications) will be added later. The Pray tab has a marked spot for them.
