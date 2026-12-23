// Together → Looking back: a gentle look at how your time went, from Our
// calendar, Our story and the faith pages. No streaks, no scores: just what
// happened, to notice and give thanks for.

import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BackButton, Body, Chip, ChipRow, Label, Note, PageHead } from '../components';
import { Rule } from '../ornaments';
import { useBooks } from '../books';
import { usePrayerRequests } from '../bulletin';
import { useJournal } from '../journal';
import { useReadingPlans } from '../reading-plans';
import { todayISO } from '../store';
import { useSharing } from '../sync/sync';
import { colors, fonts } from '../theme';
import { useCalendar, useMemories } from './data';
import { CATEGORIES, CategoryKey, colorHex, dayNo, isoFromDayNo, minutesOf, occurrencesByDay, parseISO, weekdayOf, whoseFor } from './model';

type Period = 'month' | 'lastMonth' | 'year' | 'twelve';

function range(p: Period, today: string): { from: string; to: string; label: string } {
  const { y, m } = parseISO(today);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (p === 'month') return { from: `${y}-${pad(m)}-01`, to: today, label: 'this month' };
  if (p === 'lastMonth') {
    const ly = m === 1 ? y - 1 : y;
    const lm = m === 1 ? 12 : m - 1;
    const end = isoFromDayNo(dayNo(`${y}-${pad(m)}-01`) - 1);
    return { from: `${ly}-${pad(lm)}-01`, to: end, label: 'last month' };
  }
  if (p === 'year') return { from: `${y}-01-01`, to: today, label: `in ${y}` };
  return { from: isoFromDayNo(dayNo(today) - 364), to: today, label: 'in the last twelve months' };
}

/** Length of a timed event in minutes (an end before the start runs past midnight). */
function durationMin(start: string | undefined, end: string | undefined): number {
  if (!end) return 60;
  const d = minutesOf(end) - minutesOf(start);
  return d > 0 ? d : d + 24 * 60;
}

const WEEKDAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];

function hours(min: number): string {
  const h = min / 60;
  if (h < 1) return `${Math.round(min)} min`;
  return `${h < 10 ? Math.round(h * 10) / 10 : Math.round(h)} ${h === 1 ? 'hour' : 'hours'}`;
}

export function LookingBack({ exit }: { exit: () => void }) {
  const today = todayISO();
  const [period, setPeriod] = useState<Period>('month');
  const cal = useCalendar();
  const { items: memories } = useMemories();
  const { items: journal } = useJournal();
  const { items: plans } = useReadingPlans();
  const { items: books } = useBooks();
  const { items: requests } = usePrayerRequests();
  const sharing = useSharing();
  const partner = sharing.partnerName || 'your partner';
  const r = range(period, today);
  const inRange = (d: string | undefined) => !!d && d >= r.from && d <= r.to;

  const stats = useMemo(() => {
    const events = cal.events.filter((e) => !e.busyOf);
    const byDay = occurrencesByDay(events, r.from, r.to);
    const cat = new Map<CategoryKey, { times: number; min: number; days: number }>();
    const who = { mine: 0, theirs: 0, ours: 0 };
    let togetherMin = 0;
    let togetherTimes = 0;
    let togetherDays = 0;
    let dates = 0;
    const weekday = Array(7).fill(0);
    byDay.forEach((list, day) => {
      for (const o of list) {
        const ev = o.ev;
        if (ev.kind !== 'event') continue; // birthdays and anniversaries aren't time spent
        const len = ev.allDay ? 0 : durationMin(ev.start, ev.end);
        const c = cat.get(ev.category) ?? { times: 0, min: 0, days: 0 };
        if (o.dayOf === 1) c.times++;
        c.min += len;
        if (ev.allDay) c.days++;
        cat.set(ev.category, c);
        const w = whoseFor(ev, cal.me);
        if (o.dayOf === 1) who[w]++;
        if (w === 'ours' || ev.category === 'date') {
          if (o.dayOf === 1) togetherTimes++;
          togetherMin += len;
          if (ev.allDay) togetherDays++;
          weekday[weekdayOf(day)] += len || 240;
        }
        if (ev.category === 'date' && o.dayOf === 1) dates++;
      }
    });
    const cats = [...cat.entries()].sort((a, b) => b[1].times - a[1].times);
    const best = weekday.indexOf(Math.max(...weekday));
    return { cats, who, togetherMin, togetherTimes, togetherDays, dates, bestDay: weekday[best] > 0 ? best : -1 };
  }, [cal.events, cal.me, r.from, r.to]);

  const logged = memories.filter((m) => inRange(m.date));
  const loggedDates = logged.filter((m) => m.kind === 'date').length;
  const milestones = logged.filter((m) => m.kind === 'milestone');
  const moments = logged.filter((m) => m.kind === 'moment');
  const photos = logged.reduce((n, m) => n + (m.photos?.length ?? 0), 0);
  const chapters = plans.reduce((n, p) => n + Object.values(p.read ?? {}).filter((d) => inRange(d)).length, 0);
  const finished = books.filter((b) => b.status === 'read' && inRange(b.finishedOn));
  const answered = requests.filter((q) => q.status === 'answered' && inRange(q.answeredOn)).length;
  const journalDays = new Set(journal.filter((j) => inRange(j.date)).map((j) => j.date)).size;
  const maxTimes = Math.max(1, ...stats.cats.map(([, c]) => c.times));
  const nothing = !stats.cats.length && !logged.length && !chapters && !finished.length && !answered && !journalDays;

  return (
    <View>
      <BackButton text="Together" onPress={exit} />
      <View style={{ marginTop: 10 }}><PageHead label="Together" title="Looking back" sub="Not a score. Just a look at how the days went, to notice and give thanks." /></View>
      <Rule spacing={20} />
      <ChipRow>
        <Chip text="This month" on={period === 'month'} onPress={() => setPeriod('month')} />
        <Chip text="Last month" on={period === 'lastMonth'} onPress={() => setPeriod('lastMonth')} />
        <Chip text="This year" on={period === 'year'} onPress={() => setPeriod('year')} />
        <Chip text="12 months" on={period === 'twelve'} onPress={() => setPeriod('twelve')} />
      </ChipRow>

      {nothing ? <Body soft italic>Nothing to look back on {r.label} yet. As you fill Our calendar and Our story, this page fills itself.</Body> : null}

      {stats.togetherTimes || loggedDates ? (
        <View style={st.block}>
          <Label>Time together</Label>
          <Text style={st.big}>{stats.togetherTimes} {stats.togetherTimes === 1 ? 'time' : 'times'}</Text>
          <Body>
            {[stats.togetherMin ? `about ${hours(stats.togetherMin)}` : null, stats.togetherDays ? `${stats.togetherDays} whole ${stats.togetherDays === 1 ? 'day' : 'days'}` : null, stats.dates ? `${stats.dates} ${stats.dates === 1 ? 'date' : 'dates'}` : null].filter(Boolean).join(' · ') || 'Planned together'} {r.label}.
          </Body>
          {stats.bestDay >= 0 ? <Note>Most of your time together was on {WEEKDAYS[stats.bestDay]}.</Note> : null}
        </View>
      ) : null}

      {stats.cats.length ? (
        <View style={st.block}>
          <Label>What filled the calendar</Label>
          {stats.cats.map(([key, c]) => {
            const def = CATEGORIES.find((x) => x.key === key)!;
            return (
              <View key={key} style={st.barRow} accessible accessibilityLabel={`${def.name}: ${c.times} times${c.min ? `, ${hours(c.min)}` : ''}`}>
                <Text style={st.barName}>{def.name}</Text>
                <View style={st.barTrack}><View style={[st.barFill, { width: `${(c.times / maxTimes) * 100}%`, backgroundColor: colorHex(def.color) }]} /></View>
                <Text style={st.barNum}>{c.times}{c.min ? ` · ${hours(c.min)}` : c.days ? ` · ${c.days}d` : ''}</Text>
              </View>
            );
          })}
          <Note>Mine {stats.who.mine} · {sharing.partnerName ? `${sharing.partnerName}’s` : 'Partner’s'} {stats.who.theirs} · Ours {stats.who.ours}. “Busy” times are left out.</Note>
        </View>
      ) : null}

      {logged.length ? (
        <View style={st.block}>
          <Label>Our story</Label>
          <Body>
            {[loggedDates ? `${loggedDates} ${loggedDates === 1 ? 'date' : 'dates'} logged` : null, moments.length ? `${moments.length} daily ${moments.length === 1 ? 'moment' : 'moments'}` : null, photos ? `${photos} ${photos === 1 ? 'photo' : 'photos'}` : null].filter(Boolean).join(' · ')}
          </Body>
          {milestones.map((m) => <Note key={m.id}>Milestone: {m.title}</Note>)}
        </View>
      ) : null}

      {chapters || finished.length || answered || journalDays ? (
        <View style={st.block}>
          <Label>Faith together</Label>
          {chapters ? <Body>{chapters} {chapters === 1 ? 'chapter' : 'chapters'} read in Reading together</Body> : null}
          {finished.length ? <Body>Finished {finished.map((b) => b.title).join(', ')}</Body> : null}
          {answered ? <Body>{answered} {answered === 1 ? 'prayer' : 'prayers'} marked as answered. Glory to God.</Body> : null}
          {journalDays ? <Body soft>Your journal: {journalDays} {journalDays === 1 ? 'day' : 'days'} written (only you see this).</Body> : null}
        </View>
      ) : null}

      <Note>Built from what is in this app on your phone{sharing.status === 'linked' ? ` and what ${partner} shares` : ''}.</Note>
    </View>
  );
}

const st = StyleSheet.create({
  block: { marginTop: 18, paddingBottom: 6 },
  big: { fontFamily: fonts.display, fontSize: 40, lineHeight: 46, color: colors.goldBright },
  barRow: { flexDirection: 'row', alignItems: 'center', minHeight: 34 },
  barName: { width: 128, fontFamily: fonts.body, fontSize: 15, color: colors.cream },
  barTrack: { flex: 1, height: 8, backgroundColor: colors.rule, borderRadius: 4, overflow: 'hidden', marginHorizontal: 8 },
  barFill: { height: 8, borderRadius: 4 },
  barNum: { minWidth: 70, textAlign: 'right', fontFamily: fonts.italic, fontSize: 14, color: colors.creamSoft },
});
