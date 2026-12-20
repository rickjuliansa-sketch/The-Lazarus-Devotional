# Design spec: 同行 · Walking Together

The aim is for the app to feel ancient, wise and holy, like a quiet liturgical book: calm, uncluttered and easy to use. The visual language comes from Byzantine and Russian icons: gold leaf, cinnabar, lapis, ochre and umber on a gesso (prepared panel) ground. All ornament is drawn in code as simple vectors. There are no raster images and no copyrighted art.

## Palette

| Token | Hex | Use |
|---|---|---|
| `gesso` | `#F3EBDB` | Page ground (the prepared icon panel) |
| `vellum` | `#FAF5EA` | The one framed panel per screen (Prayer of the Hour), rows |
| `lapis` | `#1C2541` | App chrome: header and tab bar |
| `lapisSoft` | `#2B3A63` | Pressed states on chrome |
| `gold` | `#B48A35` | Gold-leaf lines, ornaments, verse numbers (decoration only, not body text) |
| `goldBright` | `#D8B866` | Gold on lapis (brand, active tab) |
| `goldLeaf` | `#EBD9A8` | Gold-leaf ground, used sparingly (today's cell in the calendar) |
| `cinnabar` | `#9E2A1E` | Small titles, links, the closing prayer |
| `ink` | `#2A1F17` | Body text (umber ink), about 14:1 on gesso |
| `inkSoft` | `#5C4A3A` | Secondary text, about 7:1 on gesso |
| `rule` | `#D9C9A6` | Hairlines |
| `onLapis` | `#CFC4AC` | Inactive tab labels, about 9:1 on lapis |

### Season accent (display only)

A small accent taken from `day.season` colours the season line, the cross beside it and the date rule. It is a quiet design touch, not a statement of vestment rubrics, since parishes vary.

| Season | Accent |
|---|---|
| Great Lent, Holy Week | violet `#4E2A5A` |
| Pascha, Bright Week, Paschal season, Ascension | cinnabar `#9E2A1E` |
| Lazarus Saturday, Palm Sunday, Pentecost | green `#3D6531` |
| Dormition Fast, Theophany Eve | lapis blue `#27477A` |
| Nativity Fast, Apostles' Fast | deep crimson `#7A1F2B` |
| Nativity season | gold `#86621B` |
| Ordinary days | dark gold `#86621B` |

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

Chinese characters fall back to the system CJK font. The app shows the gesso colour until the fonts have loaded.

## Ornaments (`src/ornaments.tsx`)

- **OrthodoxCross**: three-bar cross with a slanted footrest.
- **Rule**: thin double gold line with a small cross or diamond in the centre. It separates the stations of the Today path.
- **Halo**: a gold arc above the saint's name.
- **Corners**: small gold corner brackets on the framed panel.
- **Tab icons**: cross (Today), candle (Pray), book (Library), calendar.

## Components

- `Station`: an unboxed block with a Cinzel label, a Cormorant title and body text.
- `Panel`: the single framed vellum panel with gold double border and corners, used for the Prayer of the Hour.
- `Reveal`: a gentle, italic cinnabar "Read …" affordance (44pt tall) that expands hidden text.
- `Passage`: scripture with gold verse numbers, collapsed to a few verses behind `Reveal`.
- `DailyEpistleGospel({ day })`: a separate block for the daily Epistle and Gospel, to be replaced by the lectionary component.
- `BackButton`: a clear "‹ Library" control, 44pt high, at the top of inner pages.

## Navigation map

Bottom tab bar on lapis, with four labelled tabs:

```
Today ── one flowing path for the chosen day (‹ › to move day, "Return to today")
Pray ─── the hour now · the eight hours of the day (tap to open) · opening prayers · Reminders (placeholder)
Library ─ eight sections, "Word – English title" ── section page (‹ Library back)
Calendar ─ month grid (civil + Old Calendar) ── tap a day → Today for that day
```

On the web, `?tab=today|pray|library|calendar` opens a tab directly (`?tab=sections` still opens Library).

## Today flow (top to bottom, like an order of service)

1. **Date heading**: weekday (Cinzel), the Old Calendar date large, the civil date in italic, the season in its accent colour, and a double rule.
2. **Prayer of the Hour** (the only framed panel): the hour's name, time and theme, its featured psalm (first verses, "Read the whole psalm") and the opening prayers behind a reveal.
3. **Commemorated today**: halo ornament, the saint's name and one line.
4. **The readings**: the kathisma (first psalm shown, the rest behind a reveal), Proverbs, then the `DailyEpistleGospel` block.
5. **Reflection**: the weekday theme.
6. **Closing**: a cross and "Through the prayers of our holy fathers…". Text source notes appear in small type at the very end.

## Principles

- One framed panel per screen at most, with breathing space instead of boxes.
- No grey microcopy in the main flow. Notes are short italics at the end of a station.
- Tap targets are at least 44pt. Body text is at least 17px and scripture 18px.
- Motion is limited to a 180ms fade between tabs.
- Reminders (phone notifications) will be added later. The Pray tab has a marked spot for them.
