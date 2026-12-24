// The seasonal look of the whole app: which picture, icon, colours and falling
// particles suit the day. The candlelit base (theme.ts) never changes; a look is
// layered on top of it. Church seasons come first (Nativity, Theophany, Lent,
// Holy Week, Pascha, Pentecost), then the time of year in the northern hemisphere.
// Image credits live in docs/image-credits.md.
import { ImageSourcePropType, Platform } from 'react-native';
import { DayInfo, gregorianToJDN } from './calendar';

export type LookKey =
  | 'advent' | 'nativity' | 'theophany' | 'winter' | 'lent' | 'holyweek'
  | 'pascha' | 'pentecost' | 'spring' | 'summer' | 'transfiguration' | 'autumn';

export type Particle = 'snow' | 'stars' | 'petals' | 'leaves' | 'fireflies' | 'motes' | null;

export type Art = { src: ImageSourcePropType; credit: string };
export type Icon = Art & { name: string };

export type Look = {
  key: LookKey;
  /** Shown large on the Today picture. */
  title: string;
  /** A short line beneath it. */
  line: string;
  /** The time of year, for the small header line ("Winter"). */
  nature: string;
  /** null while a picture is not available yet: a drawn scene stands in. */
  painting: Art | null;
  icon?: Icon;
  /** Text-safe accent on the dark ground (season line, labels, active tab). */
  accent: string;
  /** A deeper version for fills and rules. */
  deep: string;
  /** Colour washed over the top of every page, fading into the candlelit night. */
  wash: string;
  particle: Particle;
  /** The star of Bethlehem shines over the picture. */
  star?: boolean;
  /** Where to focus the painting when it is cropped (0 = top, 1 = bottom). */
  focusY?: number;
  /** Arch frame colour, the season's gold, button colours and hairlines. */
  frame: string;
  gold: string;
  btn: string;
  btnInk: string;
  hairline: string;
};

/* ------------------------------ Pictures ----------------------------- */

const P: Record<string, Art | null> = {
  winter: { src: require('../assets/seasons/winter.jpg'), credit: 'Ivan Shishkin, Winter (1890). Public domain.' },
  frost: { src: require('../assets/seasons/winter-frost.jpg'), credit: 'Ivan Shishkin, Winter in the Forest (Hoarfrost) (1877). Public domain.' },
  march: { src: require('../assets/seasons/march.jpg'), credit: 'Isaac Levitan, March (1895). Public domain.' },
  spring: { src: require('../assets/seasons/spring.jpg'), credit: 'Alexei Savrasov, The Rooks Have Come Back (1871). Public domain.' },
  summer: { src: require('../assets/seasons/summer.jpg'), credit: 'Ivan Shishkin, Rye (1878). Public domain.' },
  autumn: { src: require('../assets/seasons/autumn.jpg'), credit: 'Isaac Levitan, Golden Autumn (1895). Public domain.' },
};

const I: Record<string, Icon | undefined> = {
  nativity: { name: 'The Nativity of Christ', src: require('../assets/seasons/icon-nativity.jpg'), credit: 'Nativity, Annunciation Cathedral, Moscow Kremlin (c. 1405). Public domain.' },
  theophany: { name: 'The Baptism of Christ', src: require('../assets/seasons/icon-theophany.jpg'), credit: 'Baptism, Annunciation Cathedral, Moscow Kremlin (c. 1405). Public domain.' },
  palms: undefined,
  crucifixion: { name: 'The Crucifixion', src: require('../assets/feasts/crucifixion.jpg'), credit: 'Coptic icon of the Crucifixion (before the 18th century). Public domain.' },
  pascha: { name: 'The Resurrection', src: require('../assets/feasts/pascha.jpg'), credit: 'Coptic icon of the Resurrection (late 18th–early 19th century). Public domain.' },
  trinity: { name: 'The Holy Trinity', src: require('../assets/seasons/icon-trinity.jpg'), credit: 'The Trinity, Andrei Rublev (c. 1411–1425), Tretyakov Gallery. Public domain.' },
  transfiguration: { name: 'The Transfiguration', src: require('../assets/feasts/transfiguration.jpg'), credit: 'Gunda Gunde Gospels, Ethiopia (c. 1540), Walters Art Museum. Public domain.' },
};

/** Great feasts on fixed dates of the Church (Julian) calendar, month-day → icon. */
const FIXED_FEASTS: Record<string, Icon> = {
  '9-8': { name: 'The Nativity of the Mother of God', src: require('../assets/feasts/nativity-theotokos.jpg'), credit: 'Nikola Obrazopisov (1863), Bulgaria. Public domain.' },
  '11-21': { name: 'The Entry of the Mother of God into the Temple', src: require('../assets/feasts/entry-theotokos.jpg'), credit: 'Icon, second half of the 14th century, Ohrid. Public domain.' },
  '12-25': { name: 'The Nativity of Christ', src: require('../assets/feasts/nativity.jpg'), credit: 'Icon, 15th century. Public domain.' },
  '2-2': { name: 'The Meeting of the Lord', src: require('../assets/feasts/meeting.jpg'), credit: 'Icon, 15th century, Metropolitan Museum of Art. Public domain (CC0).' },
  '9-14': { name: 'The Exaltation of the Cross', src: require('../assets/feasts/exaltation-cross.jpg'), credit: 'Russian icon, 1490s. Public domain.' },
  '3-25': { name: 'The Annunciation', src: require('../assets/feasts/annunciation.jpg'), credit: 'Icon, 19th century, Gomel region. Public domain.' },
  '8-15': { name: 'The Dormition of the Mother of God', src: require('../assets/feasts/dormition.jpg'), credit: 'Coptic icon, 19th century. Public domain.' },
};
const ASCENSION: Icon = { name: 'The Ascension', src: require('../assets/feasts/ascension.jpg'), credit: 'Vasilyevsky tier, 1408, Tretyakov Gallery. Public domain.' };

/* ------------------------------- Looks ------------------------------- */

const LOOKS: Record<LookKey, Look> = {
  advent: {
    key: 'advent', title: 'The Nativity Fast', line: 'Waiting in the dark for the Light.', nature: 'Winter',
    painting: P.winter, icon: I.nativity, accent: '#A9C4E4', deep: '#2A3A52', wash: '#1C2A3E', particle: 'snow', focusY: 0.55, star: true,
    frame: '#2A4C80', gold: '#D9B45E', btn: '#B3323A', btnInk: '#FFF6E4', hairline: 'rgba(217,180,94,0.35)',
  },
  nativity: {
    key: 'nativity', title: 'Christ is born!', line: 'Glorify him! The twelve days of Christmas.', nature: 'Winter',
    painting: P.winter, icon: I.nativity, accent: '#F0C566', deep: '#7A1E26', wash: '#3A1418', particle: 'stars', focusY: 0.55, star: true,
    frame: '#7A1E26', gold: '#F0C566', btn: '#B3323A', btnInk: '#FFF6E4', hairline: 'rgba(240,197,102,0.4)',
  },
  theophany: {
    key: 'theophany', title: 'Theophany', line: 'The waters of the Jordan, and the Spirit as a dove.', nature: 'Winter',
    painting: P.frost, icon: I.theophany, accent: '#9FD0E0', deep: '#1F4250', wash: '#14303A', particle: 'snow', focusY: 0.5,
    frame: '#1F4E72', gold: '#D8E2EA', btn: '#2A6A8E', btnInk: '#FFFFFF', hairline: 'rgba(216,226,234,0.35)',
  },
  winter: {
    key: 'winter', title: 'Winter', line: 'The quiet of snow, and a candle in the window.', nature: 'Winter',
    painting: P.frost, accent: '#B4C8DE', deep: '#2C3A4C', wash: '#1A2533', particle: 'snow', focusY: 0.5,
    frame: '#2C4462', gold: '#D9B45E', btn: '#8E2A30', btnInk: '#FFF6E4', hairline: 'rgba(217,180,94,0.3)',
  },
  lent: {
    key: 'lent', title: 'Great Lent', line: 'The bright sadness. Snow melting, the first light of spring.', nature: 'Late winter',
    painting: P.march, accent: '#C3A6D6', deep: '#3B2A4C', wash: '#241A30', particle: 'motes', focusY: 0.6,
    frame: '#4E3358', gold: '#B79A68', btn: '#6E4A7A', btnInk: '#FFF6E4', hairline: 'rgba(183,154,104,0.3)',
  },
  holyweek: {
    key: 'holyweek', title: 'Holy Week', line: 'Behold, the Bridegroom comes at midnight.', nature: 'Spring',
    painting: P.march, icon: I.crucifixion, accent: '#D88A8A', deep: '#4A1A22', wash: '#2A0E14', particle: null, focusY: 0.6,
    frame: '#2B1612', gold: '#A8874A', btn: '#7A1A22', btnInk: '#FFF6E4', hairline: 'rgba(168,135,74,0.28)',
  },
  pascha: {
    key: 'pascha', title: 'Christ is risen!', line: 'Truly he is risen! Spring and the empty tomb.', nature: 'Spring',
    painting: P.spring, icon: I.pascha, accent: '#F7B07A', deep: '#8A1E24', wash: '#7A1A17', particle: 'petals', focusY: 0.5,
    frame: '#B8261F', gold: '#F7D67A', btn: '#FFF6E4', btnInk: '#8E1A1A', hairline: 'rgba(255,230,160,0.45)',
  },
  pentecost: {
    key: 'pentecost', title: 'Pentecost', line: 'Green branches and the coming of the Holy Spirit.', nature: 'Early summer',
    painting: P.summer, icon: I.trinity, accent: '#A9CC84', deep: '#2E4A22', wash: '#18261A', particle: 'petals', focusY: 0.5,
    frame: '#1F5A38', gold: '#E2C065', btn: '#E2C065', btnInk: '#173D2A', hairline: 'rgba(226,192,101,0.35)',
  },
  spring: {
    key: 'spring', title: 'Spring', line: 'The earth wakes; the rooks come back.', nature: 'Spring',
    painting: P.spring, accent: '#B9D08E', deep: '#34482A', wash: '#1C2618', particle: 'petals', focusY: 0.5,
    frame: '#3E6A34', gold: '#E8C878', btn: '#4E8A44', btnInk: '#FFF6E4', hairline: 'rgba(232,200,120,0.35)',
  },
  summer: {
    key: 'summer', title: 'Summer', line: 'Long light over the fields of rye.', nature: 'Summer',
    painting: P.summer, accent: '#E3C36A', deep: '#4E4018', wash: '#2A2410', particle: 'fireflies', focusY: 0.55,
    frame: '#5A6A2A', gold: '#E8C25A', btn: '#2F6FA0', btnInk: '#FFF6E4', hairline: 'rgba(232,194,90,0.35)',
  },
  transfiguration: {
    key: 'transfiguration', title: 'The Transfiguration', line: 'Light on the mountain; fruit and grain blessed.', nature: 'Late summer',
    painting: P.summer, icon: I.transfiguration, accent: '#F2D27A', deep: '#5A4618', wash: '#2E2610', particle: 'fireflies', focusY: 0.55,
    frame: '#24507A', gold: '#F2D27A', btn: '#F2D27A', btnInk: '#1E2E44', hairline: 'rgba(242,210,122,0.4)',
  },
  autumn: {
    key: 'autumn', title: 'Autumn', line: 'Golden leaves, and the harvest gathered in.', nature: 'Autumn',
    painting: P.autumn, accent: '#E8A05A', deep: '#5A2E12', wash: '#2E1A0C', particle: 'leaves', focusY: 0.55,
    frame: '#5A2E12', gold: '#E2A54E', btn: '#A8461E', btnInk: '#FFF6E4', hairline: 'rgba(226,165,78,0.35)',
  },
};

export const LOOK_KEYS = Object.keys(LOOKS) as LookKey[];

/** The look for a day: Church season first, then the time of year (civil month). */
export function lookFor(day: DayInfo): Look {
  return LOOKS[lookKeyFor(day)];
}

function lookKeyFor(day: DayInfo): LookKey {
  const override = previewOverride();
  if (override) return override;
  const { m, d } = day.julian;
  const fromPascha = day.jdn - gregorianToJDN(day.pascha);
  switch (day.season) {
    case 'Lazarus Saturday':
    case 'Palm Sunday':
      return 'holyweek';
    case 'Holy Week': return 'holyweek';
    case 'Great Lent': return 'lent';
    case 'Pascha':
    case 'Bright Week':
    case 'Paschal season':
    case 'Ascension':
      return 'pascha';
    case 'Pentecost': return 'pentecost';
    case 'Nativity season': return 'nativity';
    case 'Nativity Fast': return 'advent';
    case 'Theophany Eve (fast)': return 'theophany';
  }
  if (fromPascha > 39 && fromPascha <= 56) return 'pentecost';
  if (m === 1 && d >= 6 && d <= 14) return 'theophany';
  if (m === 8 && d >= 6 && d <= 13) return 'transfiguration';
  const civil = day.gregorian.m;
  if (civil === 12 || civil <= 2) return 'winter';
  if (civil <= 5) return 'spring';
  if (civil <= 8) return 'summer';
  return 'autumn';
}

/** The icon of the day: the look's icon, but palms for Lazarus Saturday and Palm Sunday. */
export function iconFor(day: DayInfo, look: Look): Look['icon'] {
  if (day.season === 'Lazarus Saturday' || day.season === 'Palm Sunday') return I.palms ?? look.icon;
  if (day.season === 'Ascension') return ASCENSION;
  return FIXED_FEASTS[`${day.julian.m}-${day.julian.d}`] ?? look.icon;
}

/** Web only: ?season=<look> shows another season's look, for previewing. */
export function previewOverride(): LookKey | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const k = new URLSearchParams(window.location.search).get('season');
  return k && k in LOOKS ? (k as LookKey) : null;
}
