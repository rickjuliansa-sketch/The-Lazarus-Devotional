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
    intro: 'The great themes of the Christian faith, explored in depth through the early Church and the Orthodox tradition, with evangelical, Anglican and Catholic views set out fairly alongside.',
    planned: ['Scripture and Tradition', 'The Holy Trinity', 'The Incarnation', 'Salvation', 'Theosis: becoming like God'],
  },
  {
    key: 'explorers',
    word: '問道',
    romanisation: 'man6 dou6',
    meaning: 'asking the Way',
    title: 'Questions for Explorers',
    intro: 'Honest answers to the questions evangelical Christians often ask about the Orthodox Church: saints, Mary, icons, liturgy, confession and more. No pressure, just a guide.',
    planned: ['Why pray to saints?', 'Mary', 'Icons', 'Your first visit to a service'],
  },
  {
    key: 'traditions',
    word: '和而不同',
    romanisation: 'wo4 ji4 bat1 tung4',
    meaning: 'in harmony, yet not the same (Confucius, Analects 13.23)',
    title: 'Christian Traditions',
    intro: 'The great families of Christians, one by one: the Church of the East, the Coptic, Ethiopian, Armenian and Syriac churches, the Eastern Orthodox and Catholic churches, and Lutherans, Reformed, Anglicans, Anabaptists, Baptists, Methodists, Pentecostals and evangelicals. Then where they differ, side by side, and what they share. Each is described as its own members would recognise it.',
    planned: ['The family tree', 'Where they differ', 'What unites us', 'Visiting other churches'],
  },
  {
    key: 'questions',
    word: 'Gewissen',
    meaning: 'conscience',
    title: 'Hard Questions',
    intro: 'Deep questions and hard topics: faith and modern thought, the body and sexuality, life and death, love and identity. Each sets out Scripture, the Fathers and church history, and the views of Catholic, evangelical and Anglican Christians fairly, with Orthodox teaching as the framework.',
    planned: ['Faith and the modern world', 'The body and sexuality', 'Life, death and violence', 'Love, identity and relationships'],
  },
  {
    key: 'society',
    word: 'Zeitgeist',
    meaning: 'the spirit of the age',
    title: 'Faith & Society',
    intro: 'Faith in public life and in the modern world: politics and government, race, migration and belonging, artificial intelligence, and how Christians have responded to the Enlightenment, modernism and postmodernism. Fair to different traditions, with research where it helps.',
    planned: ['Politics and government', 'Race, migration and belonging', 'AI and technology', 'The Enlightenment, modernism and postmodernism'],
  },
  {
    key: 'saints',
    word: '見證',
    romanisation: 'gin3 zing3',
    meaning: 'witness',
    title: 'Saints',
    intro: 'More than one hundred saints, mostly from the first thousand years, with many women among them. New lives are added every month.',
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
    key: 'seasons',
    word: '患難',
    romanisation: 'waan6 naan6',
    meaning: 'hardship (as in the saying: hardship shows true love)',
    title: 'Hard Seasons',
    intro: 'The hard seasons a couple walks through together: caring for ageing parents, disability, addiction, and grief and loss. Scripture, the Fathers and the Church\'s experience, with research where it helps, and practical steps for the days themselves.',
    planned: ['Ageing parents', 'Disability', 'Addiction', 'Grief and loss'],
  },
  {
    key: 'menwomen',
    word: '陰陽',
    romanisation: 'jam1 joeng4',
    meaning: 'yin and yang: shade and sun',
    title: 'Men & Women',
    intro: 'Being a man, being a woman, and how the two belong together: Scripture, the Fathers and church history, insights from Chinese thought, and what psychology and sociology have found. Also parenthood, from waiting for a child to passing on the faith. Different Christian views are set out fairly.',
    planned: ['Being a man', 'Being a woman', 'Man and woman together', 'Parenthood'],
  },
  {
    key: 'psychology',
    word: 'Gemüt',
    meaning: 'temperament, the heart and mind together',
    title: 'Personality & Psychology',
    intro: 'Personality types and what psychology has learned about the mind, emotions and love, read through a Christian lens. Research pieces are marked and cite the studies they rest on. Personality describes tendencies, never destiny.',
    planned: ['Personality types', 'Personality in marriage', 'Mind, emotions and relationships'],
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
    planned: ['Spiritual friendship', 'Community and the local church', 'Hospitality'],
  },
];

export const MORE_THEMES = ['Church', 'Healing', 'Rest', 'Work', 'Money', 'Grief', 'Anxiety', 'Discernment', 'Scripture', 'Creation', 'Personality', 'Culture', 'Ministry', 'Evangelism'];

export const THEMES_SECTION: Section = {
  key: 'themes',
  word: '',
  meaning: 'the Christian life, day to day',
  title: 'Life & Faith',
  intro: 'The Christian life day to day: church and finding one, confession and counselling, rest and work, money, grief and worry, making decisions, reading the Bible, caring for creation, how we are made, how faith meets culture, how we serve and how we share the faith.',
  planned: [],
};

export function sectionTitle(s: Section): string {
  return `${s.word} – ${s.title}`;
}
