// Visual theme: "Candlelit night", a church at Vespers. Warm near-black grounds,
// wine red, beeswax gold that glows, candle-cream text. See docs/design.md for the
// full spec and the contrast ratios. Display only: no content or logic here.

export const colors = {
  night: '#15100C', // page ground (warm near-black umber)
  panel: '#1F1712', // framed panel, quote blocks, pressed rows
  chrome: '#0E0A08', // header and tab bar, darker than the page
  chromeSoft: '#241A13', // pressed states on chrome
  wine: '#6E1A22', // deep oxblood: fills and selected chips (never text)
  wineGlow: '#5A1A1C', // the red heart of the candle glow (gradients only)
  gold: '#B8913F', // gold hairlines and ornaments; also chevrons (6.4:1)
  goldText: '#D2AE5C', // small gold text: verse numbers, numerals, credits
  goldBright: '#E9CB7E', // headings, brand, active tab: the glowing gold
  goldLeaf: '#3A2C18', // a dark gold-leaf ground: today's cell in the calendar
  ember: '#E0806A', // candle-lit cinnabar: labels, links, rubrics, Gospel
  cream: '#E8DCC4', // body and scripture text (candle-cream)
  creamSoft: '#BEAE94', // secondary text
  rule: '#3D3022', // hairlines between rows (decorative, not text)
  onChrome: '#A39276', // inactive tab labels
  lapisLight: '#8FA8D6', // "events" in the history timeline
};

/** Soft gold glow for display headings (kept faint: no neon). */
export const glow = {
  textShadowColor: 'rgba(233, 203, 126, 0.28)',
  textShadowOffset: { width: 0, height: 0 },
  textShadowRadius: 14,
};

/** Font family names, as registered with useFonts in App.tsx. */
export const fonts = {
  display: 'CormorantGaramond_600SemiBold',
  displayItalic: 'CormorantGaramond_500Medium_Italic',
  caps: 'Cinzel_600SemiBold',
  body: 'EBGaramond_400Regular',
  bodyMedium: 'EBGaramond_500Medium',
  italic: 'EBGaramond_400Regular_Italic',
  inscription: 'Marcellus_400Regular', // brand and small inscriptions
  ui: 'Inter_500Medium', // navigation, buttons, small labels
  uiBold: 'Inter_600SemiBold',
};

/** Shared sizes, so the type scale stays consistent. */
export const type = {
  display: 34,
  title: 26,
  caps: 12,
  body: 17,
  scripture: 18,
  note: 15,
};

/**
 * A quiet accent colour for the liturgical season of the day. This is a design
 * touch, not a statement of vestment rubrics (parish practice varies).
 */
export function seasonColor(season: string | null): string {
  switch (season) {
    case 'Great Lent':
    case 'Holy Week':
      return '#B596C4';
    case 'Pascha':
    case 'Bright Week':
    case 'Paschal season':
    case 'Ascension':
      return '#E0806A';
    case 'Lazarus Saturday':
    case 'Palm Sunday':
    case 'Pentecost':
      return '#9DBB7E';
    case 'Dormition Fast':
    case 'Theophany Eve (fast)':
      return '#8FA8D6';
    case 'Nativity Fast':
    case "Apostles' Fast":
      return '#D06A5E';
    default:
      return '#D2AE5C';
  }
}
