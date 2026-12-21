// The surprise time of each day's photo moment, the same on both phones:
// somewhere between 10 am and 9 pm, picked from the date.

/** Minutes after midnight for the day's moment ("YYYY-MM-DD"). */
export function momentMinute(day: string): number {
  let h = 2166136261;
  for (const c of `moment:${day}`) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const start = 10 * 60;
  const span = 11 * 60;
  return start + (h % span);
}
