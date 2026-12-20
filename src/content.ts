// PLACEHOLDER CONTENT for the first preview. The full saints list (100 entries),
// theology entries and themed sections are being written separately and will
// replace this file's sample data. Dates are Julian (Old Calendar), "MM-DD".
// Dates checked against the Russian Church calendar (azbyka.ru, holytrinityorthodox.com), 2026-12-20.

import { librarySaintsOn, Saint } from './library';

export type SaintStub = { name: string; line: string; saint?: Saint };

export const SAINTS_SAMPLE: Record<string, SaintStub[]> = {
  '01-06': [{ name: 'Theophany of Our Lord', line: 'The baptism of Christ in the Jordan, when the Trinity was revealed.' }],
  '01-17': [{ name: 'St Antony the Great', line: 'Egyptian monk of the 3rd–4th centuries, often called the father of monasticism.' }],
  '02-03': [{ name: 'St Nicholas of Japan', line: 'Russian missionary who brought the Orthodox faith to Japan and translated the services into Japanese.' }],
  '03-31': [{ name: 'St Innocent of Alaska', line: 'Missionary priest and later bishop in Alaska and Siberia, then Metropolitan of Moscow.' }],
  '05-09': [{ name: 'St Nicholas of Myra: Translation of his Relics', line: 'The bringing of St Nicholas’s relics from Myra to Bari in 1087.' }],
  '07-27': [{ name: 'St Herman of Alaska (glorification)', line: 'His glorification as a saint in 1970.' }],
  '09-23': [{ name: 'St Innocent of Alaska (glorification)', line: 'His glorification as a saint in 1977.' }],
  '04-01': [{ name: 'St Mary of Egypt', line: 'Desert ascetic whose life is a great story of repentance; also honoured on the 5th Sunday of Lent.' }],
  '07-22': [{ name: 'St Mary Magdalene', line: 'Myrrh-bearer and the first witness of the Resurrection, called "equal to the apostles".' }],
  '08-28': [{ name: 'St Moses the Black', line: 'Former robber who became a monk and teacher in the Egyptian desert, remembered for his humility.' }],
  '09-01': [{ name: 'Church New Year; St Symeon the Stylite', line: 'The start of the Church year, and a 5th-century ascetic who prayed on a pillar.' }],
  '12-04': [{ name: 'St Barbara the Great Martyr', line: 'Early martyr, one of the most loved women saints of the East.' }],
  '12-06': [{ name: 'St Nicholas of Myra', line: '4th-century bishop famous for his care for the poor. (That he attended Nicaea is tradition, not documented history.)' }],
  '12-07': [{ name: 'St Ambrose of Milan', line: '4th-century bishop of Milan and hymn-writer, who baptised St Augustine.' }],
  '12-12': [{ name: 'St Spyridon of Trimythous', line: 'Shepherd who became a bishop in Cyprus, known for simplicity and wonder-working.' }],
  '12-13': [{ name: 'St Herman of Alaska', line: 'Monk of the Valaam mission to Alaska who cared for the native Aleut people.' }],
  '12-25': [{ name: 'The Nativity of Christ', line: 'The birth of our Lord in Bethlehem.' }],
};

function displayName(s: Saint): string {
  return /^(St|Sts|The|Holy)\b/.test(s.name) ? s.name : `St ${s.name}`;
}

function firstSentence(t: string): string {
  const m = /^(.+?[.!?])(\s|$)/.exec(t);
  return m ? m[1] : t;
}

const norm = (t: string) => t.toLowerCase().replace(/^(st|sts|the)\s+/, '').split(/[ :(]/)[0].replace(/h/g, '');

/** Saints for a Julian date: full lives from the Library first, then the sample list. */
export function saintsFor(julianMonth: number, julianDay: number): SaintStub[] {
  const key = `${String(julianMonth).padStart(2, '0')}-${String(julianDay).padStart(2, '0')}`;
  const lib: SaintStub[] = librarySaintsOn(julianMonth, julianDay).map(({ saint, occasion }) => ({
    name: displayName(saint) + (occasion && !/repose|martyrdom|death/i.test(occasion) ? ` (${occasion.toLowerCase()})` : ''),
    line: firstSentence(saint.short_answer),
    saint,
  }));
  const seen = new Set(lib.map((x) => norm(x.saint!.name)));
  const samples = (SAINTS_SAMPLE[key] ?? []).filter((x) => !seen.has(norm(x.name)));
  return [...lib, ...samples];
}

// One short reflection per day of the week, following the traditional
// weekday themes of the Orthodox week. Placeholder until daily reflections are written.
export const WEEKDAY_REFLECTIONS: { theme: string; text: string }[] = [
  {
    theme: 'Sunday: the Resurrection',
    text: 'Every Sunday is a small Pascha. The week begins not with our effort but with Christ’s victory over death. Whatever today holds, it is lived in the light of an empty tomb.',
  },
  {
    theme: 'Monday: the holy angels',
    text: 'The Church remembers the angels on Mondays. We are not alone in our prayer: the whole of creation, seen and unseen, is turned towards God. Today, pray as one voice in a great choir.',
  },
  {
    theme: 'Tuesday: St John the Baptist',
    text: 'John said, "He must increase, but I must decrease" (John 3:30). Repentance is not self-hatred but making room. Where could you step aside today so that Christ, or someone else, can be seen?',
  },
  {
    theme: 'Wednesday: the Cross and the Theotokos',
    text: 'Wednesday honours the Cross and the Mother of God, and is kept as a fast day because it was on a Wednesday that Judas agreed to betray the Lord. Mary stayed faithful to the foot of the Cross. Today, choose faithfulness in small things: a kept promise, an honest word, a loyal friendship.',
  },
  {
    theme: 'Thursday: the apostles and St Nicholas',
    text: 'The apostles were ordinary people sent out with good news. St Nicholas gave in secret. Today, look for one simple, hidden way to carry kindness to someone else.',
  },
  {
    theme: 'Friday: the Cross',
    text: 'On Fridays the Church stands at the Cross. Love that suffers for another is not wasted. Bring to God today whatever is heavy, and the people who carry heavy things.',
  },
  {
    theme: 'Saturday: the Theotokos, all saints and the departed',
    text: 'Saturday remembers the Mother of God, the saints and all who have died in faith. In Christ the Church is one family, living and departed. Pray today for someone you have lost, and ask the saints to pray for you.',
  },
];

// Sections, titled "German/Cantonese word – English title".
// Cantonese romanisation is Jyutping. Native-speaker check before launch.
export type Section = {
  key: string;
  word: string;
  romanisation?: string;
  meaning: string;
  title: string;
  intro: string;
  planned: string[];
};

export const SECTIONS: Section[] = [
  {
    key: 'prayers',
    word: 'Sehnsucht',
    meaning: 'longing',
    title: 'Prayers',
    intro: 'The daily round of prayer: the canonical hours, morning and evening prayers, and prayers for particular needs.',
    planned: ['The canonical hours explained', 'Morning prayers', 'Evening prayers', 'The Jesus Prayer', 'Prayers before and after meals'],
  },
  {
    key: 'theology',
    word: '道',
    romanisation: 'dou6',
    meaning: 'the Way, the Word',
    title: 'Theology',
    intro: 'Core teachings of the Orthodox faith, explained fairly and plainly, with the views of other Christian traditions set out accurately.',
    planned: ['The Holy Trinity (deep)', 'Theosis: becoming like God (deep)', 'Free will', 'Sin and repentance', 'Prayer', 'Morality', 'What is hell?'],
  },
  {
    key: 'saints',
    word: '見證',
    romanisation: 'gin3 zing3',
    meaning: 'witness',
    title: 'Saints',
    intro: 'One hundred saints to begin with, mostly from the first thousand years, with many women among them.',
    planned: ['St Moses the Black', 'St Mary of Egypt', 'St Herman of Alaska', 'St Innocent of Alaska', 'St Nicholas of Japan', '…and 95 more'],
  },
  {
    key: 'history',
    word: 'Überlieferung',
    meaning: 'handing down',
    title: 'Church History',
    intro: 'A timeline of the Fathers and the councils, with lifespans and key dates.',
    planned: [
      '325: First Council of Nicaea',
      '381: First Council of Constantinople',
      '431: Council of Ephesus',
      '451: Council of Chalcedon',
      '553: Second Council of Constantinople',
      '680–681: Third Council of Constantinople',
      '787: Second Council of Nicaea',
    ],
  },
  {
    key: 'persecuted',
    word: 'Standhaftigkeit',
    meaning: 'steadfastness',
    title: 'The Persecuted Church',
    intro: 'Christians who suffer for their faith today, and how to pray for them. Figures come from the Open Doors World Watch List and are labelled as estimates from an advocacy organisation.',
    planned: ['What the World Watch List measures', 'Countries to pray for', 'Martyrs of the 20th century', 'How to help'],
  },
  {
    key: 'family',
    word: '緣',
    romanisation: 'jyun4',
    meaning: 'a destined bond',
    title: 'Marriage & Family',
    intro: 'One path from singleness to family life: dating, relationship, engagement, marriage, and raising a family.',
    planned: ['Singleness', 'Dating', 'Relationship', 'Engagement', 'Marriage (deep)', 'Family life'],
  },
  {
    key: 'conflict',
    word: 'Versöhnung',
    meaning: 'reconciliation',
    title: 'Conflict & Repair',
    intro: 'How to disagree well, ask forgiveness, and rebuild trust. Practical tools are kept in short separate guides.',
    planned: ['Forgiveness in the tradition', 'Guide: a repair conversation', 'Guide: weekly check-in'],
  },
  {
    key: 'friendship',
    word: '知己',
    romanisation: 'zi1 gei2',
    meaning: 'a friend who truly knows you',
    title: 'Friendship & Community',
    intro: 'Friendship, community and life together in the Church.',
    planned: ['Spiritual friendship', 'Community and the parish', 'Hospitality'],
  },
];

export const MORE_THEMES = ['Personality', 'Culture', 'Ministry', 'Evangelism'];

export const THEMES_SECTION: Section = {
  key: 'themes',
  word: '',
  meaning: 'personality, culture, ministry, evangelism',
  title: 'Further themes',
  intro: 'Wider questions of the Christian life: how we are made, how faith meets culture, how we serve, and how we share the faith.',
  planned: [],
};

export function sectionTitle(s: Section): string {
  return `${s.word} – ${s.title}`;
}
