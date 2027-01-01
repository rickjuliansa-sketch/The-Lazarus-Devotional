// "Going deeper": one gentle invitation a week from the Library, so the daily
// prayer can open onto something more without crowding the day. Around feasts
// and fasts the invitation follows the Church's calendar; otherwise it turns
// through a short list chosen for couples. It changes once a week (Sunday),
// never daily, so there is time to actually read it together.

import { DayInfo, julianToJDN, paschaJDN } from './calendar';
import { Entry, Guide, sectionContent } from './library';

export type InviteRef = { section: string; id: string };
export type Invitation = InviteRef & { why: string; kind: 'entry' | 'guide'; entry?: Entry; guide?: Guide };

const r = (section: string, id: string): InviteRef => ({ section, id });

/** Seasons in priority order. `from`/`to` are day offsets from Pascha, or Julian dates. */
type Rule = { why: string; items: InviteRef[] } & (
  | { pascha: [number, number] }
  | { julian: [[number, number], [number, number]] }
);

const RULES: Rule[] = [
  { pascha: [-6, -1], why: 'For Holy Week: what the Cross and the empty tomb mean.', items: [r('theology', 'cross-resurrection')] },
  { pascha: [0, 6], why: 'For Bright Week: Christ is risen. What did he save us for?', items: [r('theology', 'salvation')] },
  { pascha: [39, 55], why: 'Between the Ascension and Pentecost: the Spirit who is promised.', items: [r('theology', 'holy-spirit')] },
  { pascha: [56, 62], why: 'For the Sunday of All Saints: why Christians ask the saints to pray for them.', items: [r('explorers', 'praying-to-saints')] },
  { pascha: [7, 38], why: 'In the Paschal season the Church reads the Acts of the Apostles: the Church is born.', items: [r('theology', 'church'), r('explorers', 'eucharist'), r('theology', 'theosis')] },
  { pascha: [-70, -57], why: 'The weeks before Lent begin with humility and coming home, like the publican and the prodigal son.', items: [r('theology', 'sin-repentance'), r('prayers', 'jesus-prayer')] },
  { pascha: [-56, -50], why: 'This Sunday the Church remembers the Last Judgment (Matthew 25).', items: [r('theology', 'hell')] },
  { pascha: [-49, -43], why: 'Lent begins with Forgiveness Sunday: asking and giving forgiveness.', items: [r('conflict', 'keeping-forgiveness-sunday')] },
  { pascha: [-42, -36], why: 'The first Sunday of Lent celebrates the restoring of the icons in 843.', items: [r('theology', 'icons')] },
  { pascha: [-35, -7], why: 'For Great Lent: prayer, fasting and a fresh start.', items: [r('explorers', 'fasting'), r('themes', 'confession-and-therapy'), r('themes', 'preparing-for-a-first-confession'), r('themes', 'a-household-giving-plan'), r('family', 'feasts-and-fasts-at-home')] },
  { julian: [[3, 22], [3, 28]], why: 'For the Annunciation (25 March): Mary’s yes to God.', items: [r('theology', 'theotokos')] },
  { julian: [[8, 1], [8, 9]], why: 'For the Transfiguration (6 August): Christ’s glory, and ours in him.', items: [r('theology', 'theosis')] },
  { julian: [[8, 10], [8, 16]], why: 'For the Dormition (15 August): how Christians face death in hope.', items: [r('theology', 'theotokos'), r('themes', 'grief-and-lament'), r('seasons', 'memory-eternal-praying-for-the-dead')] },
  { julian: [[9, 11], [9, 17]], why: 'For the Exaltation of the Cross (14 September).', items: [r('theology', 'cross-resurrection')] },
  { julian: [[12, 18], [12, 31]], why: 'For the Nativity: why God became one of us.', items: [r('theology', 'incarnation'), r('menwomen', 'parenthood-as-a-calling')] },
  { julian: [[1, 1], [1, 4]], why: 'For the Nativity season: why God became one of us.', items: [r('theology', 'incarnation')] },
  { julian: [[1, 5], [1, 13]], why: 'For Theophany (6 January): the baptism of Christ, and our own.', items: [r('theology', 'theophany'), r('theology', 'mysteries')] },
  { julian: [[11, 15], [12, 17]], why: 'For the Nativity Fast: making room for Christ.', items: [r('family', 'feasts-and-fasts-at-home'), r('explorers', 'fasting'), r('themes', 'a-gentle-weekly-sabbath'), r('theology', 'theotokos'), r('menwomen', 'blessing-your-children'), r('family', 'praying-for-each-other')] },
  { julian: [[6, 1], [6, 28]], why: 'For the Apostles’ Fast: the Church the apostles founded.', items: [r('theology', 'church'), r('explorers', 'what-we-share')] },
];

// The rest of the year: a turning list for two people walking together.
const ORDINARY: InviteRef[] = [
  r('family', 'couple-daily-prayer-rule'),
  r('theology', 'trinity'),
  r('family', 'reading-scripture-together'),
  r('explorers', 'what-we-share'),
  r('conflict', 'weekly-check-in'),
  r('theology', 'scripture-tradition'),
  r('themes', 'a-gentle-weekly-sabbath'),
  r('family', 'marriage-as-a-path-to-holiness'),
  r('themes', 'lectio-divina'),
  r('theology', 'salvation'),
  r('family', 'praying-for-each-other'),
  r('explorers', 'prayer-corner'),
  r('friendship', 'practising-hospitality-at-home'),
  r('theology', 'free-will'),
  r('traditions', 'what-unites-us'),
  r('themes', 'praying-the-psalms'),
  r('conflict', 'apologising-well'),
  r('theology', 'incarnation'),
  r('themes', 'offering-your-workday'),
  r('persecuted', 'pray-for-persecuted'),
  r('explorers', 'first-visit'),
  r('theology', 'prayer'),
  r('themes', 'creation-nature-and-stewardship'),
  r('family', 'couple-check-in'),
  r('theology', 'theosis'),
  r('themes', 'making-a-big-decision'),
  r('friendship', 'spiritual-friendship'),
  r('theology', 'morality'),
  r('themes', 'a-household-giving-plan'),
  r('menwomen', 'talking-about-roles-and-expectations'),
  r('themes', 'why-go-to-church'),
  r('traditions', 'comparing-traditions-as-a-couple'),
  r('society', 'talking-politics-as-a-couple'),
  r('menwomen', 'yin-yang-and-christ'),
  r('themes', 'when-to-see-a-counsellor'),
  r('society', 'reading-the-times-together'),
  r('menwomen', 'parenthood-as-a-calling'),
  r('psychology', 'a-personality-evening-for-couples'),
  r('seasons', 'honouring-ageing-parents'),
  r('psychology', 'naming-feelings-together'),
  r('society', 'the-stranger-in-scripture'),
  r('psychology', 'what-makes-love-last-research'),
  r('seasons', 'grieving-together-as-a-couple'),
  r('psychology', 'introvert-and-extrovert-together'),
  r('society', 'using-ai-wisely-at-home'),
  r('psychology', 'a-simple-rule-of-life-for-two'),
  r('family', 'your-two-families'),
  r('family', 'meeting-each-others-family'),
];
const ORDINARY_WHY = 'This week, something to read together.';

function resolve(ref: InviteRef, why: string): Invitation | null {
  const c = sectionContent(ref.section);
  if (!c) return null;
  const entry = c.entries.find((e) => e.id === ref.id);
  if (entry) return { ...ref, why, kind: 'entry', entry };
  const guide = (c.guides ?? []).find((g) => g.id === ref.id);
  if (guide) return { ...ref, why, kind: 'guide', guide };
  return null;
}

/** Weeks counted from a Sunday, so the invitation turns over on Sundays. */
const weekOf = (jdn: number) => Math.floor((jdn + 1) / 7);

export function invitationFor(day: DayInfo): Invitation | null {
  const p = paschaJDN(day.julian.y);
  const week = weekOf(day.jdn);
  for (const rule of RULES) {
    let start: number, end: number;
    if ('pascha' in rule) {
      [start, end] = [p + rule.pascha[0], p + rule.pascha[1]];
    } else {
      const [[m1, d1], [m2, d2]] = rule.julian;
      start = julianToJDN({ y: day.julian.y, m: m1, d: d1 });
      end = julianToJDN({ y: day.julian.y, m: m2, d: d2 });
    }
    if (day.jdn < start || day.jdn > end) continue;
    // Within a season, turn through its items week by week.
    const i = (week - weekOf(start)) % rule.items.length;
    const inv = resolve(rule.items[i], rule.why);
    if (inv) return inv;
  }
  return resolve(ORDINARY[((week % ORDINARY.length) + ORDINARY.length) % ORDINARY.length], ORDINARY_WHY);
}

/** Which Library section holds an invitation (for opening it). */
export function invitationTitle(inv: Invitation): string {
  return inv.entry?.title ?? inv.guide?.title ?? '';
}
