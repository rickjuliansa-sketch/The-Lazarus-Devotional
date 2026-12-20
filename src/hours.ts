// The canonical hours of the Orthodox daily cycle, mapped onto clock time.
// The clock windows are an approximation for personal prayer (monasteries and
// parishes keep their own times). Psalm numbers follow the Septuagint (LXX).
// Psalm lists follow the Horologion (weekday forms; checked 2026-12-20).

export type Hour = {
  key: string;
  name: string;
  from: number; // hour of day, inclusive
  to: number; // hour of day, exclusive
  theme: string;
  psalms: number[]; // all psalms of the office
  featured: number; // the psalm shown in full in the app
};

export const HOURS: Hour[] = [
  {
    key: 'midnight',
    name: 'Midnight Office',
    from: 0,
    to: 3,
    theme: 'Keeping watch in the night, waiting for the Bridegroom who comes at midnight (Matthew 25).',
    psalms: [50, 118, 120, 133],
    featured: 50,
  },
  {
    key: 'matins',
    name: 'Matins',
    from: 3,
    to: 6,
    theme: 'Before dawn the Church greets the coming light. Matins opens with six psalms read in stillness.',
    psalms: [3, 37, 62, 87, 102, 142],
    featured: 62,
  },
  {
    key: 'first',
    name: 'The First Hour',
    from: 6,
    to: 9,
    theme: 'The start of the day: offering the work ahead to God and asking him to guide our steps.',
    psalms: [5, 89, 100],
    featured: 5,
  },
  {
    key: 'third',
    name: 'The Third Hour',
    from: 9,
    to: 12,
    theme: 'Mid-morning, the hour the Holy Spirit came down on the apostles at Pentecost (Acts 2:15).',
    psalms: [16, 24, 50],
    featured: 24,
  },
  {
    key: 'sixth',
    name: 'The Sixth Hour',
    from: 12,
    to: 15,
    theme: 'Midday, when Christ hung on the Cross and darkness covered the land (Matthew 27:45; Luke 23:44). A pause in the busiest part of the day.',
    psalms: [53, 54, 90],
    featured: 90,
  },
  {
    key: 'ninth',
    name: 'The Ninth Hour',
    from: 15,
    to: 18,
    theme: 'Mid-afternoon, the hour Christ gave up his spirit on the Cross (Mark 15:34–37).',
    psalms: [83, 84, 85],
    featured: 83,
  },
  {
    key: 'vespers',
    name: 'Vespers',
    from: 18,
    to: 21,
    theme: 'Evening, and in the Church the start of a new day. Thanksgiving for the day that is ending.',
    psalms: [103, 140, 141, 129, 116],
    featured: 140,
  },
  {
    key: 'compline',
    name: 'Compline',
    from: 21,
    to: 24,
    theme: 'Before sleep: asking forgiveness, and entrusting body and soul to God for the night.',
    psalms: [50, 69, 142],
    featured: 142,
  },
];

export function currentHour(now = new Date()): Hour {
  const h = now.getHours();
  return HOURS.find((x) => h >= x.from && h < x.to) ?? HOURS[0];
}

export function clock(h: number): string {
  const hh = h % 24;
  const suffix = hh < 12 ? 'am' : 'pm';
  const twelve = hh % 12 === 0 ? 12 : hh % 12;
  return `${twelve} ${suffix}`;
}

// The Trisagion prayers, which open every hour, in the form a layperson uses
// when praying alone. Ancient texts in their common traditional English wording.
const LAY_BLESSING = 'Through the prayers of our holy fathers, Lord Jesus Christ our God, have mercy on us. Amen.';
const GLORY = 'Glory to the Father, and to the Son, and to the Holy Spirit, now and ever and unto ages of ages. Amen.';
export const TRISAGION: string[] = [
  LAY_BLESSING,
  'Glory to thee, our God, glory to thee.',
  'O heavenly King, the Comforter, the Spirit of truth, who art everywhere present and fillest all things, treasury of blessings and giver of life: come and abide in us, cleanse us from every impurity, and save our souls, O good One.',
  'Holy God, Holy Mighty, Holy Immortal, have mercy on us. (three times)',
  GLORY,
  'O most holy Trinity, have mercy on us. O Lord, cleanse us from our sins. O Master, pardon our transgressions. O Holy One, visit and heal our infirmities, for thy name’s sake.',
  'Lord, have mercy. (three times)',
  GLORY,
  'Our Father, who art in heaven, hallowed be thy name; thy kingdom come; thy will be done, on earth as it is in heaven. Give us this day our daily bread; and forgive us our trespasses, as we forgive those who trespass against us; and lead us not into temptation, but deliver us from the evil one.',
  LAY_BLESSING,
];
