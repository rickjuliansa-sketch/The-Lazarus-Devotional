// Daily scripture readings of the Russian (Slavic) Orthodox lectionary, on the
// Julian calendar.
//
// The reading tables and the rules below are ported from orthocal-python
// (https://github.com/brianglass/orthocal-python, MIT licence, (c) Brian Glass):
// calendarium/liturgics/year.py (ByzantineYear, SlavicYear) and day.py (Day).
// Texts: New Testament from the World English Bible, Old Testament from
// Brenton's Septuagint, both public domain (see scripts/build-lectionary.py).
//
// "pdist" is a day's distance in days from Pascha. The liturgical year used for
// readings runs from one Zacchaeus Sunday (Pascha − 77) to the next.

import table from './data/lectionary.json';
import { julianToJDN, jdnToJulian, paschaJDN } from './calendar';

type Row = [number, number, number, 'E' | 'G' | 'H' | 'V', string, number, number, number];
// [pdist, month, day, source, desc, ordering, pericopeId, isSlavicOnly]

const ROWS = (table as unknown as { r: Row[] }).r;
const PERICOPES = (table as unknown as { p: Record<string, string> }).p;

const FIXED = 999;
const F = {
  FathersSix: 1001, FathersSeventh: 1002, DemetriusSaturday: 1003, SynaxisUnmercenaries: 1004,
  SatBeforeElevationMoved: 1005, SatBeforeElevation: 1006, SunBeforeElevation: 1007, SatAfterElevation: 1008,
  SunAfterElevation: 1009, SunForefathers: 1010, SatBeforeNativity: 1011, SunBeforeNativity: 1012,
  RoyalHoursNativityFriday: 1013, EveNativity: 1014, SatBeforeNativityEve: 1015, SunBeforeNativityEve: 1016,
  SatAfterNativityBeforeTheophany: 1017, SatAfterNativityFriday: 1018, SatAfterNativity: 1019,
  SunAfterNativityMonday: 1020, SunAfterNativity: 1021, SatBeforeTheophany: 1022, SatBeforeTheophanyJan: 1023,
  SunBeforeTheophany: 1024, RoyalHoursTheophanyFriday: 1025, TheophanyEve: 1026, SatBeforeTheophanyEve: 1027,
  SunBeforeTheophanyEve: 1028, SatAfterTheophany: 1029, SunAfterTheophany: 1030, NewMartyrsRussia: 1031,
  AnnunciationParemFriday: 1032, AnnunciationSat: 1033, AnnunciationSun: 1034, AnnunciationMon: 1035,
  AnnunciationParemEve: 1036, AnnunciationWeekday: 1037, LeavetakingTheophanyWeekday: 1038,
};

const mod7 = (n: number) => ((n % 7) + 7) % 7;
/** 0 = Sunday … 6 = Saturday (Pascha is a Sunday). */
const wd = (pdist: number) => mod7(pdist);

function weekends(d: number) {
  const w = wd(d);
  return {
    satBefore: d - w - 1,
    sunBefore: d - 7 + mod7(7 - w),
    satAfter: d + 7 - mod7(w + 1),
    sunAfter: d + 7 - w,
  };
}

/** The Slavic liturgical year for the Pascha of `year` (Julian calendar). */
class SlavicYear {
  readonly pascha: number;
  readonly nextPascha: number;
  readonly elevation: number;
  readonly theophany: number;
  readonly nativity: number;
  readonly annunciation: number;
  readonly nativityTheotokos: number;
  readonly el: ReturnType<typeof weekends>;
  readonly th: ReturnType<typeof weekends>;
  readonly na: ReturnType<typeof weekends>;
  readonly forefathers: number;
  readonly lukanJump: number;
  readonly lukanThreshold: number;
  readonly firstSunLuke: number;
  readonly extraSundays: number;
  readonly reserves: number[];
  readonly noDaily: Set<number>;
  readonly floats: Map<number, number>;
  readonly paremias: Map<number, boolean>;

  constructor(readonly year: number) {
    this.pascha = paschaJDN(year);
    this.nextPascha = paschaJDN(year + 1);
    const dtp = (m: number, d: number, y: number) => julianToJDN({ y, m, d }) - this.pascha;
    this.elevation = dtp(9, 14, year);
    this.theophany = dtp(1, 6, year + 1);
    this.nativity = dtp(12, 25, year);
    this.annunciation = dtp(3, 25, year);
    this.nativityTheotokos = dtp(9, 8, year);
    this.el = weekends(this.elevation);
    this.th = weekends(this.theophany);
    this.na = weekends(this.nativity);

    this.forefathers = this.nativity - 14 + mod7(7 - wd(this.nativity));
    this.lukanJump = 49 + 1 + 7 * 17 - (this.el.sunAfter + 1);
    this.lukanThreshold = this.el.sunAfter;
    this.firstSunLuke = this.el.sunAfter + 7;
    this.extraSundays = Math.floor((this.nextPascha - 12 * 7 - (this.pascha + this.th.sunAfter)) / 7);

    // Sunday Gospels left unread, saved for the Sundays between Theophany and the Triodion.
    const reserves: number[] = [];
    const firstLuke = 49 + 7 * 18;
    const thirteenthLuke = firstLuke + 7 * 13;
    if (this.extraSundays) {
      for (let p = this.forefathers + this.lukanJump + 7; p <= thirteenthLuke; p += 7) reserves.push(p);
      const remainder = this.extraSundays - reserves.length;
      if (remainder) {
        for (let p = firstLuke - remainder * 7; p < firstLuke - 6; p += 7) reserves.push(p);
      }
    }
    this.reserves = reserves;

    const nd = new Set<number>([
      this.th.sunBefore, this.th.sunAfter, this.theophany - 5, this.theophany - 1, this.theophany,
      this.forefathers, this.na.sunBefore, this.nativity - 1, this.nativity, this.nativity + 1, this.na.sunAfter,
    ]);
    if (this.th.satAfter === this.theophany + 1) nd.add(this.th.satAfter);
    if (wd(this.annunciation) === 6) nd.add(this.annunciation);
    this.noDaily = nd;

    // Lenten weekday paremias of some feasts move to the day before.
    const par = new Map<number, boolean>();
    for (const [m, d] of [[2, 24], [2, 27], [3, 9], [3, 31], [4, 7], [4, 23], [4, 25], [4, 30]]) {
      const p = dtp(m, d, year);
      if (-44 < p && p < -7 && wd(p) > 1) {
        par.set(p, false);
        par.set(p - 1, true);
      }
    }
    this.paremias = par;
    this.floats = this.computeFloats(dtp);
  }

  private computeFloats(dtp: (m: number, d: number, y: number) => number): Map<number, number> {
    const f = new Map<number, number>();
    const y = this.year;
    const sundayNearest = (p: number) => (wd(p) < 4 ? p - wd(p) : p + 7 - wd(p));

    f.set(sundayNearest(dtp(7, 16, y)), F.FathersSix);
    let p = dtp(10, 11, y);
    if (wd(p) > 0) p += 7 - wd(p);
    f.set(p, F.FathersSeventh);
    p = dtp(10, 26, y);
    f.set(p - wd(p) - 1, F.DemetriusSaturday);
    p = dtp(11, 1, y);
    f.set(p + 7 - wd(p), F.SynaxisUnmercenaries);
    f.set(this.el.sunBefore, F.SunBeforeElevation);
    f.set(this.el.satAfter, F.SatAfterElevation);
    f.set(this.el.sunAfter, F.SunAfterElevation);
    f.set(this.forefathers, F.SunForefathers);
    f.set(this.th.satAfter, F.SatAfterTheophany);
    f.set(this.th.sunAfter, F.SunAfterTheophany);
    p = dtp(1, 25, y + 1);
    f.set(wd(p) < 4 ? p - wd(p) : p - wd(p) + 7, F.NewMartyrsRussia);

    const leaveTheophany = this.theophany + 8;
    if (wd(leaveTheophany) !== 6 && wd(leaveTheophany) !== 0) f.set(leaveTheophany, F.LeavetakingTheophanyWeekday);

    if (this.el.satBefore === this.nativityTheotokos) f.set(this.elevation - 1, F.SatBeforeElevationMoved);
    else f.set(this.el.satBefore, F.SatBeforeElevation);

    const eve = this.nativity - 1;
    if (eve === this.na.satBefore) {
      f.set(this.nativity - 2, F.RoyalHoursNativityFriday);
      f.set(this.na.sunBefore, F.SunBeforeNativity);
      f.set(eve, F.SatBeforeNativityEve);
    } else if (eve === this.na.sunBefore) {
      f.set(this.nativity - 3, F.RoyalHoursNativityFriday);
      f.set(this.na.satBefore, F.SatBeforeNativity);
      f.set(eve, F.SunBeforeNativityEve);
    } else {
      f.set(eve, F.EveNativity);
      f.set(this.na.satBefore, F.SatBeforeNativity);
      f.set(this.na.sunBefore, F.SunBeforeNativity);
    }

    const th = this.theophany;
    switch (wd(this.nativity)) {
      case 0:
        f.set(this.na.satAfter, F.SatAfterNativityBeforeTheophany);
        f.set(this.nativity + 1, F.SunAfterNativityMonday);
        f.set(this.th.sunBefore, F.SunBeforeTheophany);
        f.set(th - 1, F.TheophanyEve);
        break;
      case 1:
        f.set(this.na.satAfter, F.SatAfterNativityBeforeTheophany);
        f.set(this.na.sunAfter, F.SunAfterNativity);
        f.set(th - 5, F.SatBeforeTheophanyJan);
        f.set(th - 1, F.TheophanyEve);
        break;
      case 2:
        f.set(this.na.satAfter, F.SatAfterNativity);
        f.set(this.na.sunAfter, F.SunAfterNativity);
        f.set(this.th.satBefore, F.SatBeforeTheophanyEve);
        f.set(th - 5, F.SatBeforeTheophanyJan);
        f.set(th - 2, F.RoyalHoursTheophanyFriday);
        break;
      case 3:
        f.set(this.na.satAfter, F.SatAfterNativity);
        f.set(this.na.sunAfter, F.SunAfterNativity);
        f.set(this.th.satBefore, F.SatBeforeTheophany);
        f.set(this.th.sunBefore, F.SunBeforeTheophanyEve);
        f.set(th - 3, F.RoyalHoursTheophanyFriday);
        break;
      case 4:
      case 5:
        f.set(this.na.satAfter, F.SatAfterNativity);
        f.set(this.na.sunAfter, F.SunAfterNativity);
        f.set(this.th.satBefore, F.SatBeforeTheophany);
        f.set(this.th.sunBefore, F.SunBeforeTheophany);
        f.set(th - 1, F.TheophanyEve);
        break;
      case 6:
        f.set(this.nativity + 6, F.SatAfterNativityFriday);
        f.set(this.na.sunAfter, F.SunAfterNativity);
        f.set(this.th.satBefore, F.SatBeforeTheophany);
        f.set(this.th.sunBefore, F.SunBeforeTheophany);
        f.set(th - 1, F.TheophanyEve);
        break;
    }

    const an = this.annunciation;
    switch (wd(an)) {
      case 6:
        f.set(an - 1, F.AnnunciationParemFriday);
        f.set(an, F.AnnunciationSat);
        break;
      case 0:
        f.set(an, F.AnnunciationSun);
        break;
      case 1:
        f.set(an, F.AnnunciationMon);
        break;
      default:
        f.set(an - 1, F.AnnunciationParemEve);
        f.set(an, F.AnnunciationWeekday);
    }
    return f;
  }
}

const years = new Map<number, SlavicYear>();
function slavicYear(y: number): SlavicYear {
  let v = years.get(y);
  if (!v) years.set(y, (v = new SlavicYear(y)));
  return v;
}

export type DailyReading = {
  kind: 'Epistle' | 'Gospel' | 'Old Testament';
  service: 'Divine Liturgy' | 'Sixth Hour' | 'Vespers';
  label: string; // e.g. "St Nicholas"; empty for the reading of the day
  display: string; // e.g. "Luke 6:17-23"
  pericope: number;
};

/** The day's readings for a JDN (any civil date). */
export function readingsForJDN(jdn: number): DailyReading[] {
  const julian = jdnToJulian(jdn);
  let y = julian.y;
  let pdist = jdn - paschaJDN(y);
  if (pdist < -77) {
    y -= 1;
    pdist = jdn - paschaJDN(y);
  }
  const Y = slavicYear(y);
  const weekday = wd(pdist);
  const daily = !Y.noDaily.has(pdist);

  let gospel: number | null = null;
  let epistle: number | null = null;
  if (daily) {
    // Gospel: Lukan jump, saved Sunday Gospels, and the move into next year's cycle.
    if (pdist === Y.firstSunLuke + 10 * 7) gospel = Y.forefathers + Y.lukanJump;
    else if (weekday === 0 && pdist > Y.th.sunAfter && Y.extraSundays > 1) {
      const i = Math.floor((pdist - Y.th.sunAfter) / 7);
      if (i - 1 >= 0 && i - 1 < Y.reserves.length) gospel = Y.reserves[i - 1];
    }
    if (gospel === null) {
      if (pdist > Y.th.satBefore) gospel = jdn - Y.nextPascha;
      else if (pdist > Y.lukanThreshold) gospel = pdist + Y.lukanJump;
      else gospel = pdist;
    }
    // Epistle: no Lukan jump.
    if (pdist === 49 + 29 * 7) epistle = Y.forefathers;
    else if (pdist >= 49 + 32 * 7) epistle = jdn - Y.nextPascha;
    else epistle = pdist;
  }

  const noMemorial = [-36, -29, -22].includes(pdist) && julian.m === 3 && [9, 24, 25, 26].includes(julian.d);
  const floatIndex = Y.floats.get(pdist);
  const movedParemias = Y.paremias.get(pdist) === true;
  const noParemias = Y.paremias.get(pdist) === false;
  const next = jdnToJulian(jdn + 1);

  const picked = ROWS.filter(([p, m, d, src, desc]) => {
    if (m === 0 && p === pdist && (src === 'H' || src === 'V')) return true;
    if (gospel !== null && m === 0 && p === gospel && src === 'G') return !(noMemorial && desc === 'Departed');
    if (epistle !== null && m === 0 && p === epistle && src === 'E') return !(noMemorial && desc === 'Departed');
    if (floatIndex && p === floatIndex) return true;
    if (p === FIXED) {
      if (movedParemias && m === next.m && d === next.d && src === 'V') return true;
      if (m === julian.m && d === julian.d) {
        if (noParemias && src === 'V') return false;
        if (m === 3 && d === 26 && [1, 2, 4].includes(weekday) && desc === 'Theotokos') return false;
        return true;
      }
    }
    return false;
  }).sort((a, b) => a[5] - b[5]);

  // A Slavic-specific row replaces the shared row in the same slot.
  const kept: Row[] = [];
  const slots = new Map<string, number>();
  for (const row of picked) {
    const key = [row[0], row[1], row[2], row[3], row[5], row[4]].join('|');
    const at = slots.get(key);
    if (at === undefined) {
      slots.set(key, kept.length);
      kept.push(row);
    } else if (row[7]) kept[at] = row;
  }

  // Show a passage once, with all its labels.
  const out: DailyReading[] = [];
  for (const [, , , src, desc, , pid] of kept) {
    const display = PERICOPES[String(pid)];
    const kind = src === 'E' ? 'Epistle' : src === 'G' ? 'Gospel' : 'Old Testament';
    const twin = out.find((r) => r.kind === kind && r.display === display);
    if (twin) {
      if (desc && !twin.label.includes(desc)) twin.label = twin.label ? `${twin.label}; ${desc}` : desc;
      continue;
    }
    out.push({
      kind,
      service: src === 'H' ? 'Sixth Hour' : src === 'V' ? 'Vespers' : 'Divine Liturgy',
      label: desc,
      display,
      pericope: pid,
    });
  }
  // Liturgy readings first (Epistle before Gospel), then the Old Testament readings.
  const rank = { Epistle: 0, Gospel: 1, 'Old Testament': 2 } as const;
  return out.sort((a, b) => rank[a.kind] - rank[b.kind]);
}

export type Verse = [number, number, string];
let TEXT: Record<string, Verse[]> | null = null;

/** Verse text of a pericope (loaded on first use). */
export function pericopeText(pid: number): Verse[] {
  if (!TEXT) TEXT = require('./data/lectionary-text.json') as Record<string, Verse[]>;
  return TEXT[String(pid)] ?? [];
}
