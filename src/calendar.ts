// Calendar helpers: the app follows the Julian (Old) calendar, as the Russian
// Orthodox Church does, and shows the civil (Gregorian) date alongside.
// All conversions go through the Julian Day Number, so they are exact for any year
// (the gap is 13 days from 1900-03-14 to 2100-02-28, then 14).

export type YMD = { y: number; m: number; d: number }; // m is 1–12

export function gregorianToJDN({ y, m, d }: YMD): number {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}

export function julianToJDN({ y, m, d }: YMD): number {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - 32083;
}

export function jdnToGregorian(jdn: number): YMD {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return { d: e - Math.floor((153 * m + 2) / 5) + 1, m: m + 3 - 12 * Math.floor(m / 10), y: 100 * b + d - 4800 + Math.floor(m / 10) };
}

export function jdnToJulian(jdn: number): YMD {
  const c = jdn + 32082;
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return { d: e - Math.floor((153 * m + 2) / 5) + 1, m: m + 3 - 12 * Math.floor(m / 10), y: d - 4800 + Math.floor(m / 10) };
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(jdn: number): number {
  return (jdn + 1) % 7;
}

export function todayYMD(now = new Date()): YMD {
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}

/** Orthodox Pascha for a given year (Julian computus). Returns its JDN. */
export function paschaJDN(year: number): number {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  return julianToJDN({ y: year, m: month, d: day });
}

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function fmt(ymd: YMD, withYear = true): string {
  return `${ymd.d} ${MONTHS[ymd.m - 1]}${withYear ? ' ' + ymd.y : ''}`;
}

export type DayInfo = {
  jdn: number;
  gregorian: YMD;
  julian: YMD;
  weekday: number;
  season: string | null; // e.g. "Great Lent", "Nativity Fast"
  pascha: YMD; // this civil year's Pascha (Gregorian)
};

/**
 * Fasting / liturgical season for the day (Typikon boundaries, checked 2026-12-20).
 */
function seasonFor(jdn: number, julian: YMD): string | null {
  const p = paschaJDN(julian.y);
  if (jdn === p) return 'Pascha';
  if (jdn > p && jdn < p + 7) return 'Bright Week';
  if (jdn >= p + 7 && jdn <= p + 38) return 'Paschal season';
  if (jdn === p + 39) return 'Ascension';
  if (jdn >= p - 48 && jdn <= p - 9) return 'Great Lent';
  if (jdn === p - 8) return 'Lazarus Saturday';
  if (jdn === p - 7) return 'Palm Sunday';
  if (jdn > p - 7 && jdn < p) return 'Holy Week';
  if (jdn === p + 49) return 'Pentecost';
  // Apostles' Fast: Monday after All Saints (Pascha + 57) to 28 June (Julian).
  const apostlesEnd = julianToJDN({ y: julian.y, m: 6, d: 28 });
  if (jdn >= p + 57 && jdn <= apostlesEnd) return "Apostles' Fast";
  if (julian.m === 8 && julian.d >= 1 && julian.d <= 14) return 'Dormition Fast';
  if ((julian.m === 11 && julian.d >= 15) || (julian.m === 12 && julian.d <= 24)) return 'Nativity Fast';
  if (julian.m === 12 && julian.d >= 25) return 'Nativity season';
  if (julian.m === 1 && julian.d <= 4) return 'Nativity season';
  if (julian.m === 1 && julian.d === 5) return 'Theophany Eve (fast)';
  return null;
}

export function dayInfo(g: YMD): DayInfo {
  const jdn = gregorianToJDN(g);
  const julian = jdnToJulian(jdn);
  return {
    jdn,
    gregorian: g,
    julian,
    weekday: weekday(jdn),
    season: seasonFor(jdn, julian),
    pascha: jdnToGregorian(paschaJDN(g.y)),
  };
}

export function addDays(g: YMD, n: number): YMD {
  return jdnToGregorian(gregorianToJDN(g) + n);
}
