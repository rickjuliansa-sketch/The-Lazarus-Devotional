// Together → Our calendar: a month of both your lives, each event coloured,
// with what each of you chose to share. Add, change, repeat, remind, import
// and export, and find evenings you are both free.

import React, { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BackButton, Body, Button, Chip, ChipRow, Field, Label, Note, PageHead } from '../components';
import { Rule } from '../ornaments';
import { ensurePermission, refreshReminders, remindersSupported } from '../reminders';
import { todayISO } from '../store';
import { colors, fonts } from '../theme';
import { canEdit, EventDraft, useCalendar } from './data';
import { DEFAULT_FREE, freeTogether, hhmm } from './free-time';
import { fromICS, toICS } from './ics';
import {
  ALLDAY_REMINDERS, CalEvent, CATEGORIES, categoryOf, CategoryKey, colorHex, dayNo, EventKind, isoFromDayNo,
  milestone, nextStart, Occurrence, occurrencesByDay, parseISO, RemindFor, reminderLabel, Repeat, repeatLine,
  showDay, showTime, TIMED_REMINDERS, timeLine, Visibility, WEEKDAY_SHORT, weekdayOf, whenLine, whoseFor, whoseToStore,
} from './model';
import { addMonths, ColorDots, DateField, FieldLabel, MonthGrid, MonthNav, SwitchRow, Swatch, TimeField } from './ui';

type Filter = 'all' | 'mine' | 'theirs' | 'ours';
type View_ =
  | { name: 'month' }
  | { name: 'edit'; ev?: CalEvent; draft?: Partial<EventDraft> }
  | { name: 'detail'; ev: CalEvent; day: string }
  | { name: 'free' }
  | { name: 'files' };

const VIS_LABEL: Record<Visibility, string> = { shared: 'Shared', busy: 'Shows as busy', private: 'Just me' };

/** Partner's name for labels. */
function usePartner(name: string | null) {
  const n = name?.trim() || 'Partner';
  return { name: n, possessive: n === 'Partner' ? 'Partner’s' : `${n}’s` };
}

export function OurCalendar({ exit, top, logDate }: { exit: () => void; top: () => void; logDate: (ev: CalEvent, day: string) => void }) {
  const cal = useCalendar();
  const today = todayISO();
  const [view, setView] = useState<View_>({ name: 'month' });
  const go = (v: View_) => { setView(v); top(); };

  if (view.name === 'edit') {
    return <EventEditor cal={cal} ev={view.ev} draft={view.draft} today={today} done={() => go({ name: 'month' })} />;
  }
  if (view.name === 'detail') {
    const ev = cal.events.find((e) => e.id === view.ev.id) ?? view.ev;
    return <EventDetail cal={cal} ev={ev} day={view.day} today={today} back={() => go({ name: 'month' })} edit={() => go({ name: 'edit', ev })} logDate={() => logDate(ev, view.day)} />;
  }
  if (view.name === 'free') {
    return <FreeTime cal={cal} today={today} back={() => go({ name: 'month' })} plan={(draft) => go({ name: 'edit', draft })} />;
  }
  if (view.name === 'files') return <CalendarFiles cal={cal} today={today} back={() => go({ name: 'month' })} />;
  return <MonthView cal={cal} today={today} exit={exit} go={go} />;
}

/* ------------------------------- Month ------------------------------ */

function MonthView({ cal, today, exit, go }: { cal: ReturnType<typeof useCalendar>; today: string; exit: () => void; go: (v: View_) => void }) {
  const t = parseISO(today);
  const [ym, setYm] = useState({ y: t.y, m: t.m });
  const [selected, setSelected] = useState(today);
  const [filter, setFilter] = useState<Filter>('all');
  const partner = usePartner(cal.sharing.partnerName);

  const shown = cal.events.filter((e) => filter === 'all' || whoseFor(e, cal.me) === filter);
  const from = isoFromDayNo(dayNo(`${ym.y}-${String(ym.m).padStart(2, '0')}-01`) - 7);
  const to = isoFromDayNo(dayNo(from) + 50);
  const byDay = useMemo(() => occurrencesByDay(shown, from, to), [shown, from, to]);
  const dayList = occurrencesByDay(shown, selected, selected).get(selected) ?? [];
  const soon = useMemo(() => upcoming(shown, today), [shown, today]);

  return (
    <View>
      <BackButton text="Together" onPress={exit} />
      <View style={{ marginTop: 10 }}>
        <PageHead label="Together" title="Our calendar" sub="Two lives, one calendar. Each of you chooses what the other sees." />
      </View>
      <Rule spacing={20} />
      <ChipRow>
        <Chip text="Everything" on={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip text="Mine" on={filter === 'mine'} onPress={() => setFilter('mine')} />
        <Chip text={partner.possessive} on={filter === 'theirs'} onPress={() => setFilter('theirs')} />
        <Chip text="Ours" on={filter === 'ours'} onPress={() => setFilter('ours')} />
      </ChipRow>
      <MonthNav y={ym.y} m={ym.m} onMove={(n) => setYm(addMonths(ym, n))} />
      <MonthGrid
        y={ym.y}
        m={ym.m}
        selected={selected}
        today={today}
        dots={(d) => (byDay.get(d) ?? []).map((o) => colorHex(o.ev.color))}
        onPick={setSelected}
      />
      {selected !== today ? <Button quiet text="Back to today" onPress={() => { setSelected(today); setYm({ y: t.y, m: t.m }); }} /> : null}

      <View style={{ marginTop: 18 }}>
        <Label>{selected === today ? 'Today' : showDay(selected)}</Label>
        {dayList.length ? (
          dayList.map((o) => <OccurrenceRow key={`${o.ev.id}-${o.start}`} o={o} me={cal.me} partner={partner.possessive} onPress={() => go({ name: 'detail', ev: o.ev, day: o.day })} />)
        ) : (
          <Body soft italic>Nothing planned.</Body>
        )}
        <View style={st.actions}>
          <Button text="Add something" onPress={() => go({ name: 'edit', draft: { date: selected } })} />
          <Button quiet text="Birthday" onPress={() => go({ name: 'edit', draft: preset('birthday', selected) })} />
          <Button quiet text="Anniversary" onPress={() => go({ name: 'edit', draft: preset('anniversary', selected) })} />
        </View>
      </View>

      <Rule mark="diamond" spacing={24} />
      <Label>Coming up</Label>
      {soon.length ? (
        soon.map((o) => (
          <OccurrenceRow key={`${o.ev.id}-${o.start}`} o={o} me={cal.me} partner={partner.possessive} when={whenLine(today, o.start)} onPress={() => go({ name: 'detail', ev: o.ev, day: o.start })} />
        ))
      ) : (
        <Body soft italic>Nothing in the next two weeks yet.</Body>
      )}

      <View style={{ marginTop: 22 }}>
        <Pressable onPress={() => go({ name: 'free' })} style={st.linkRow} accessibilityRole="button">
          <Text style={st.linkTitle}>When are we both free?</Text>
          <Text style={st.linkSub}>Evenings and weekends with nothing planned for either of you</Text>
        </Pressable>
        <Pressable onPress={() => go({ name: 'files' })} style={st.linkRow} accessibilityRole="button">
          <Text style={st.linkTitle}>Bring in or send out</Text>
          <Text style={st.linkSub}>Copy events from Google or Apple Calendar, or put ours on your phone’s calendar</Text>
        </Pressable>
      </View>
      <Note>{cal.sharing.status === 'linked' ? `Shared events appear on ${partner.possessive.replace('’s', '')}’s phone within seconds.` : 'Everything stays on this phone until you link your phones (Together → Share with your partner).'}</Note>
    </View>
  );
}

function preset(kind: EventKind, date: string): Partial<EventDraft> {
  return { kind, date, allDay: true, repeat: 'yearly', category: kind as CategoryKey, color: categoryOf(kind as CategoryKey).color, remind: [960], remindFor: 'both' };
}

/** The next two weeks, plus birthdays and anniversaries in the next two months. */
function upcoming(events: CalEvent[], today: string): Occurrence[] {
  const two = occurrencesByDay(events, isoFromDayNo(dayNo(today) + 1), isoFromDayNo(dayNo(today) + 14));
  const list: Occurrence[] = [];
  two.forEach((os) => os.forEach((o) => { if (o.dayOf === 1) list.push(o); }));
  for (const ev of events) {
    if (ev.kind === 'event') continue;
    const n = nextStart(ev, isoFromDayNo(dayNo(today) + 15), 45);
    if (n) list.push({ ev, start: n, day: n, dayOf: 1, span: 1 });
  }
  return list.sort((a, b) => a.start.localeCompare(b.start) || (a.ev.start ?? '').localeCompare(b.ev.start ?? '')).slice(0, 12);
}

function OccurrenceRow({ o, me, partner, when, onPress }: { o: Occurrence; me: string | null; partner: string; when?: string; onPress: () => void }) {
  const w = whoseFor(o.ev, me);
  const who = w === 'mine' ? 'Mine' : w === 'ours' ? 'Ours' : partner;
  const mile = milestone(o.ev, o.start);
  const bits = [when, timeLine(o), who, mile, o.ev.visibility === 'private' ? 'just me' : o.ev.visibility === 'busy' && !o.ev.busyOf ? 'shows as busy' : null].filter(Boolean);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.row, pressed && { backgroundColor: colors.panel }]} accessibilityRole="button" accessibilityLabel={`${o.ev.title}. ${bits.join(', ')}`}>
      <Swatch color={o.ev.color} tall />
      <View style={{ flex: 1 }}>
        <Text style={[st.rowTitle, o.ev.busyOf && { fontFamily: fonts.italic, color: colors.creamSoft }]}>{o.ev.title}</Text>
        <Text style={st.rowSub}>{bits.join(' · ')}</Text>
      </View>
    </Pressable>
  );
}

/* ------------------------------- Detail ----------------------------- */

function EventDetail({ cal, ev, day, today, back, edit, logDate }: { cal: ReturnType<typeof useCalendar>; ev: CalEvent; day: string; today: string; back: () => void; edit: () => void; logDate: () => void }) {
  const [ask, setAsk] = useState(false);
  const partner = usePartner(cal.sharing.partnerName);
  const w = whoseFor(ev, cal.me);
  const editable = canEdit(ev, cal.me);
  const mile = milestone(ev, day);
  const remove = (onlyThisDay: boolean) => {
    if (onlyThisDay) cal.skipDay(ev, day);
    else cal.remove(ev);
    refreshReminders().catch(() => {});
    back();
  };

  if (ev.busyOf && !editable) {
    return (
      <View>
        <BackButton text="Our calendar" onPress={back} />
        <View style={{ marginTop: 10 }}><PageHead title="Busy" sub={`${partner.name} is busy at this time.`} /></View>
        <Rule />
        <Body>{showDay(day, true)} · {timeLine({ ev })}</Body>
        {ev.repeat !== 'none' ? <Body soft>{repeatLine(ev)}</Body> : null}
        <Note>{partner.name} chose to show only that this time is taken.</Note>
      </View>
    );
  }

  return (
    <View>
      <BackButton text="Our calendar" onPress={back} />
      <View style={{ marginTop: 10 }}>
        <PageHead label={categoryOf(ev.category).name} title={ev.title} sub={mile ? mile.charAt(0).toUpperCase() + mile.slice(1) : undefined} />
      </View>
      <Rule />
      <View style={st.detailLine}><Swatch color={ev.color} /><Text style={st.detailText}>{showDay(day, true)}</Text></View>
      <Body>{timeLine({ ev })}</Body>
      {ev.repeat !== 'none' ? <Body soft>{repeatLine(ev)}</Body> : null}
      <Body soft>{w === 'mine' ? 'Mine' : w === 'ours' ? 'Ours' : partner.possessive} · {VIS_LABEL[ev.visibility]}</Body>
      {ev.place ? (
        <Pressable onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.place!)}`)} accessibilityRole="link">
          <Text style={st.link}>{ev.place} (open map)</Text>
        </Pressable>
      ) : null}
      {ev.notes ? <Body>{ev.notes}</Body> : null}
      {ev.remind?.length ? <Note>Reminder: {ev.remind.map((m) => reminderLabel(ev, m)).join(', ')} · {ev.remindFor === 'both' ? 'for both of you' : w === 'ours' ? 'for both of you' : `for ${w === 'mine' ? 'you' : partner.name}`}</Note> : null}

      <View style={[st.actions, { marginTop: 20 }]}>
        {editable ? <Button text="Change" onPress={edit} /> : null}
        {Platform.OS === 'web' ? <Button quiet text="Add to my phone’s calendar" onPress={() => downloadICS(ev.title, toICS([ev]))} /> : null}
        {day <= today && ev.kind === 'event' ? <Button quiet text="Log this date" onPress={logDate} /> : null}
      </View>
      {editable ? (
        <View style={{ marginTop: 16 }}>
          {ask ? (
            <View>
              <Text style={st.ask}>{ev.repeat === 'none' ? 'Delete this?' : 'Delete just this day, or every time?'}</Text>
              <View style={st.actions}>
                {ev.repeat !== 'none' ? <Button quiet text="Just this day" onPress={() => remove(true)} /> : null}
                <Button quiet text={ev.repeat === 'none' ? 'Delete' : 'Every time'} onPress={() => remove(false)} />
                <Button quiet text="Keep" onPress={() => setAsk(false)} />
              </View>
            </View>
          ) : (
            <Button quiet text="Delete" onPress={() => setAsk(true)} />
          )}
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------- Editor ----------------------------- */

const REPEATS: { key: Repeat; label: string }[] = [
  { key: 'none', label: 'Once' },
  { key: 'daily', label: 'Every day' },
  { key: 'weekly', label: 'Every week' },
  { key: 'fortnightly', label: 'Every 2 weeks' },
  { key: 'monthly', label: 'Every month' },
  { key: 'yearly', label: 'Every year' },
];

function EventEditor({ cal, ev, draft, today, done }: { cal: ReturnType<typeof useCalendar>; ev?: CalEvent; draft?: Partial<EventDraft>; today: string; done: () => void }) {
  const partner = usePartner(cal.sharing.partnerName);
  const startKind: EventKind = ev?.kind ?? draft?.kind ?? 'event';
  const initialWhose = ev ? whoseFor(ev, cal.me) : draft?.whose ? (draft.whose === 'both' ? 'ours' : 'mine') : 'mine';
  const [title, setTitle] = useState(ev?.title ?? draft?.title ?? '');
  const [kind, setKind] = useState<EventKind>(startKind);
  const [whose, setWhose] = useState<'mine' | 'theirs' | 'ours'>(initialWhose);
  const [category, setCategory] = useState<CategoryKey>(ev?.category ?? draft?.category ?? 'other');
  const [color, setColor] = useState(ev?.color ?? draft?.color ?? categoryOf(ev?.category ?? draft?.category ?? 'other').color);
  const [colorPicked, setColorPicked] = useState(!!ev);
  const [date, setDate] = useState(ev?.date ?? draft?.date ?? today);
  const [allDay, setAllDay] = useState(ev?.allDay ?? draft?.allDay ?? false);
  const [start, setStart] = useState<string | undefined>(ev?.start ?? draft?.start ?? '19:00');
  const [end, setEnd] = useState<string | undefined>(ev?.end ?? draft?.end ?? '21:00');
  const [days, setDays] = useState(ev?.days ?? 1);
  const [repeat, setRepeat] = useState<Repeat>(ev?.repeat ?? draft?.repeat ?? 'none');
  const [weekdays, setWeekdays] = useState<number[]>(ev?.weekdays ?? [weekdayOf(ev?.date ?? draft?.date ?? today)]);
  const [until, setUntil] = useState<string | undefined>(ev?.until);
  const [visibility, setVisibility] = useState<Visibility>(ev?.visibility ?? 'shared');
  const [remind, setRemind] = useState<number[]>(ev?.remind ?? draft?.remind ?? []);
  const [remindFor, setRemindFor] = useState<RemindFor>(ev?.remindFor ?? draft?.remindFor ?? 'owner');
  const [place, setPlace] = useState(ev?.place ?? '');
  const [notes, setNotes] = useState(ev?.notes ?? '');
  const [denied, setDenied] = useState(false);

  const pickCategory = (c: CategoryKey) => {
    setCategory(c);
    if (!colorPicked) setColor(categoryOf(c).color);
  };
  const pickKind = (k: EventKind) => {
    setKind(k);
    if (k !== 'event') {
      setAllDay(true);
      setRepeat('yearly');
      pickCategory(k as CategoryKey);
      if (!remind.length) setRemind([960]);
      setRemindFor('both');
    } else if (category === 'birthday' || category === 'anniversary') pickCategory('other');
  };
  const toggleAllDay = (v: boolean) => {
    setAllDay(v);
    setRemind([]); // the choices differ for all-day and timed events
  };
  const toggleRemind = (min: number) => setRemind((xs) => (xs.includes(min) ? xs.filter((x) => x !== min) : [...xs, min].slice(-3)));

  const placeholder = kind === 'birthday' ? 'Whose birthday? e.g. Mum’s birthday' : kind === 'anniversary' ? 'e.g. Our first date' : 'What is it? e.g. Dinner at ours';
  const valid = title.trim().length > 0 && (allDay || !!start);

  const save = async () => {
    if (!valid) return;
    const d: EventDraft = {
      title: title.trim(),
      kind,
      whose: whoseToStore(whose, ev?.by ?? 'me', cal.me),
      visibility,
      date,
      allDay,
      start: allDay ? undefined : start,
      end: allDay ? undefined : end,
      days: allDay && days > 1 ? days : undefined,
      repeat,
      weekdays: repeat === 'weekly' || repeat === 'fortnightly' ? (weekdays.length ? weekdays : [weekdayOf(date)]) : undefined,
      until: repeat !== 'none' ? until : undefined,
      skip: ev?.skip,
      category,
      color,
      remind,
      remindFor,
      place: place.trim() || undefined,
      notes: notes.trim() || undefined,
      importUid: ev?.importUid,
    };
    if (remind.length && remindersSupported) {
      const ok = await ensurePermission();
      setDenied(!ok);
    }
    cal.save(d, ev);
    refreshReminders().catch(() => {});
    done();
  };

  return (
    <View>
      <BackButton text="Our calendar" onPress={done} />
      <View style={{ marginTop: 10 }}><PageHead label="Our calendar" title={ev ? 'Change' : kind === 'birthday' ? 'A birthday' : kind === 'anniversary' ? 'An anniversary' : 'Something new'} /></View>
      <Rule spacing={18} />

      <Field value={title} onChange={setTitle} placeholder={placeholder} label="Title" autoFocus={!ev} />
      <ChipRow>
        <Chip text="Event" on={kind === 'event'} onPress={() => pickKind('event')} />
        <Chip text="Birthday" on={kind === 'birthday'} onPress={() => pickKind('birthday')} />
        <Chip text="Anniversary" on={kind === 'anniversary'} onPress={() => pickKind('anniversary')} />
      </ChipRow>

      <FieldLabel>Whose is it?</FieldLabel>
      <ChipRow>
        <Chip text="Mine" on={whose === 'mine'} onPress={() => setWhose('mine')} />
        <Chip text={partner.possessive} on={whose === 'theirs'} onPress={() => setWhose('theirs')} />
        <Chip text="Ours" on={whose === 'ours'} onPress={() => setWhose('ours')} />
      </ChipRow>

      <FieldLabel>Who can see it?</FieldLabel>
      <ChipRow>
        <Chip text="Both of us" on={visibility === 'shared'} onPress={() => setVisibility('shared')} />
        <Chip text="Show as busy" on={visibility === 'busy'} onPress={() => setVisibility('busy')} />
        <Chip text="Just me" on={visibility === 'private'} onPress={() => setVisibility('private')} />
      </ChipRow>
      <Note>{visibility === 'shared' ? `${partner.name === 'Partner' ? 'Your partner' : partner.name} sees everything about it.` : visibility === 'busy' ? `${partner.name === 'Partner' ? 'Your partner' : partner.name} sees only “Busy” at this time. The details stay on this phone.` : 'Only on this phone. Nobody else sees it.'}</Note>

      {kind === 'event' ? (
        <>
          <FieldLabel>What kind of thing?</FieldLabel>
          <ChipRow>
            {CATEGORIES.filter((c) => c.key !== 'birthday' && c.key !== 'anniversary').map((c) => (
              <Chip key={c.key} text={c.name} on={category === c.key} onPress={() => pickCategory(c.key)} />
            ))}
          </ChipRow>
        </>
      ) : null}

      <DateField label={kind === 'birthday' ? 'Date of birth (or this year’s date)' : kind === 'anniversary' ? 'The day it began' : 'Day'} value={date} onChange={(d) => { setDate(d); if (repeat === 'weekly' || repeat === 'fortnightly') setWeekdays((w) => (w.length === 1 ? [weekdayOf(d)] : w)); }} today={today} />
      {kind === 'event' ? <SwitchRow title="All day" detail="Holidays, trips, a whole day out" value={allDay} onChange={toggleAllDay} /> : null}
      {allDay && kind === 'event' ? (
        <View style={st.stepper}>
          <Text style={st.stepLabel}>Lasts {days} {days === 1 ? 'day' : 'days'}</Text>
          <Button quiet text="−" label="One day fewer" onPress={() => setDays(Math.max(1, days - 1))} />
          <Button quiet text="+" label="One day more" onPress={() => setDays(Math.min(60, days + 1))} />
        </View>
      ) : null}
      {!allDay ? (
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <TimeField label="Starts" value={start} onChange={setStart} />
          <TimeField label="Ends" value={end} onChange={setEnd} />
        </View>
      ) : null}

      <FieldLabel>Repeats</FieldLabel>
      <ChipRow>
        {REPEATS.map((r) => <Chip key={r.key} text={r.label} on={repeat === r.key} onPress={() => setRepeat(r.key)} />)}
      </ChipRow>
      {repeat === 'weekly' || repeat === 'fortnightly' ? (
        <ChipRow>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <Chip key={d} text={WEEKDAY_SHORT[d]} on={weekdays.includes(d)} onPress={() => setWeekdays((w) => (w.includes(d) ? w.filter((x) => x !== d) : [...w, d]))} />
          ))}
        </ChipRow>
      ) : null}
      {repeat !== 'none' ? (
        <>
          <SwitchRow title="Stops on a date" value={!!until} onChange={(v) => setUntil(v ? isoFromDayNo(dayNo(date) + 90) : undefined)} />
          {until ? <DateField label="Last time" value={until} onChange={setUntil} today={today} /> : null}
        </>
      ) : null}

      <FieldLabel>Colour</FieldLabel>
      <ColorDots value={color} onChange={(c) => { setColor(c); setColorPicked(true); }} />

      <FieldLabel>Remind</FieldLabel>
      <ChipRow>
        {(allDay ? ALLDAY_REMINDERS : TIMED_REMINDERS).map((r) => <Chip key={r.min} text={r.label} on={remind.includes(r.min)} onPress={() => toggleRemind(r.min)} />)}
      </ChipRow>
      {remind.length && whose !== 'ours' ? (
        <ChipRow>
          <Chip text={whose === 'mine' ? 'Just me' : `Just ${partner.name === 'Partner' ? 'my partner' : partner.name}`} on={remindFor === 'owner'} onPress={() => setRemindFor('owner')} />
          <Chip text="Both of us" on={remindFor === 'both'} onPress={() => setRemindFor('both')} />
        </ChipRow>
      ) : null}
      {remind.length ? (
        <Note>
          {remindersSupported
            ? 'Your phone will remind you, even when the app is closed.'
            : 'Turn on reminders in Pray → Reminders (once per phone), and the app reminds you, give or take a few minutes. Or open the event and tap “Add to my phone’s calendar”.'}
        </Note>
      ) : null}
      {denied ? <Note>Reminders are turned off for this app in your phone’s settings. You can allow them there.</Note> : null}

      <View style={{ marginTop: 10 }}>
        <Field value={place} onChange={setPlace} placeholder="Where (optional)" label="Where" />
        <Field value={notes} onChange={setNotes} placeholder="Notes (optional)" multiline label="Notes" />
      </View>

      <View style={st.actions}>
        <Button text="Save" onPress={save} disabled={!valid} />
        <Button quiet text="Cancel" onPress={done} />
      </View>
    </View>
  );
}

/* ----------------------------- Free time ---------------------------- */

function FreeTime({ cal, today, back, plan }: { cal: ReturnType<typeof useCalendar>; today: string; back: () => void; plan: (d: Partial<EventDraft>) => void }) {
  const [weekendOnly, setWeekendOnly] = useState(false);
  const now = new Date();
  const slots = freeTogether(cal.events, today, now.getHours() * 60 + now.getMinutes(), DEFAULT_FREE).filter((s) => !weekendOnly || [0, 6].includes(weekdayOf(s.day)));
  const partner = usePartner(cal.sharing.partnerName);
  return (
    <View>
      <BackButton text="Our calendar" onPress={back} />
      <View style={{ marginTop: 10 }}><PageHead label="Our calendar" title="When are we both free?" sub="Evenings (6–10 pm) and weekends (10 am–10 pm) in the next three weeks with nothing planned for either of you." /></View>
      <Rule spacing={18} />
      <ChipRow>
        <Chip text="Any day" on={!weekendOnly} onPress={() => setWeekendOnly(false)} />
        <Chip text="Weekends" on={weekendOnly} onPress={() => setWeekendOnly(true)} />
      </ChipRow>
      {slots.length ? (
        slots.slice(0, 30).map((s) => (
          <Pressable
            key={`${s.day}-${s.from}`}
            onPress={() => plan({ date: s.day, start: hhmm(s.from), end: hhmm(Math.min(s.to, s.from + 180)), whose: 'both', category: 'date', color: 'ember', title: '' })}
            style={({ pressed }) => [st.row, pressed && { backgroundColor: colors.panel }]}
            accessibilityRole="button"
            accessibilityLabel={`${showDay(s.day)}, free from ${showTime(hhmm(s.from))} to ${showTime(hhmm(s.to))}. Plan something`}
          >
            <View style={{ flex: 1 }}>
              <Text style={st.rowTitle}>{showDay(s.day)}</Text>
              <Text style={st.rowSub}>Free {showTime(hhmm(s.from))} – {showTime(hhmm(s.to))} · {whenLine(today, s.day)}</Text>
            </View>
            <Text style={st.plan}>Plan ›</Text>
          </Pressable>
        ))
      ) : (
        <Body soft italic>No shared free evenings in the next three weeks. Perhaps something can move?</Body>
      )}
      <Note>{cal.sharing.status === 'linked' ? `This uses everything in Our calendar, including ${partner.possessive} “busy” times. Plans that are only in other calendars are not known here.` : 'Once your phones are linked, this also counts your partner’s plans.'}</Note>
    </View>
  );
}

/* --------------------------- Import / export ------------------------ */

export function downloadICS(name: string, text: string) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 40) || 'event'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function pickFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.ics,text/calendar';
    input.style.display = 'none';
    input.onchange = async () => {
      const f = input.files?.[0];
      input.remove();
      resolve(f ? await f.text() : null);
    };
    document.body.appendChild(input);
    input.click();
  });
}

function CalendarFiles({ cal, today, back }: { cal: ReturnType<typeof useCalendar>; today: string; back: () => void }) {
  const [whose, setWhose] = useState<'mine' | 'ours'>('mine');
  const [visibility, setVisibility] = useState<Visibility>('busy');
  const [result, setResult] = useState<string | null>(null);
  const web = Platform.OS === 'web';

  const doImport = async () => {
    const text = await pickFile();
    if (!text) return;
    const r = fromICS(text, today);
    const known = new Set(cal.events.map((e) => e.importUid).filter(Boolean));
    const fresh = r.events.filter((e) => !known.has(e.importUid));
    const n = cal.importMany(
      fresh.map((e) => ({ ...e, whose: whose === 'ours' ? 'both' : 'by', visibility, remindFor: 'owner', color: whose === 'ours' ? 'ember' : 'gold', category: whose === 'ours' ? 'together' : 'other' })),
    );
    const bits = [`Added ${n} ${n === 1 ? 'event' : 'events'}.`];
    if (r.events.length - fresh.length) bits.push(`${r.events.length - fresh.length} were already here.`);
    if (r.skippedOld) bits.push(`${r.skippedOld} older ones were left out.`);
    if (r.simplified) bits.push(`${r.simplified} with unusual repeats came in as single events.`);
    setResult(bits.join(' '));
    refreshReminders().catch(() => {});
  };

  return (
    <View>
      <BackButton text="Our calendar" onPress={back} />
      <View style={{ marginTop: 10 }}><PageHead label="Our calendar" title="Bring in or send out" /></View>
      <Rule spacing={18} />

      <Label>Put our calendar on your phone</Label>
      <Body>Makes a calendar file with everything here, reminders included. Open it and your phone’s calendar (Apple or Google) adds the events and reminds you, even when this app is closed.</Body>
      {web ? (
        <View style={st.actions}><Button text="Make the file" onPress={() => downloadICS('Our calendar', toICS(cal.events.filter((e) => !e.busyOf)))} disabled={!cal.events.length} /></View>
      ) : (
        <Note>This works in the web app.</Note>
      )}
      <Note>It is a copy: later changes here don’t update it. For one event, open it and tap “Add to my phone’s calendar”.</Note>

      <Rule mark="diamond" spacing={24} />
      <Label>Copy in from Google or Apple Calendar</Label>
      <Body>First save your calendar as a file. Google: on a computer, calendar.google.com → Settings → Import & export → Export. Apple: on a Mac, Calendar → File → Export.</Body>
      <FieldLabel>These events are</FieldLabel>
      <ChipRow>
        <Chip text="Mine" on={whose === 'mine'} onPress={() => setWhose('mine')} />
        <Chip text="Ours" on={whose === 'ours'} onPress={() => setWhose('ours')} />
      </ChipRow>
      <FieldLabel>Who can see them?</FieldLabel>
      <ChipRow>
        <Chip text="Both of us" on={visibility === 'shared'} onPress={() => setVisibility('shared')} />
        <Chip text="Show as busy" on={visibility === 'busy'} onPress={() => setVisibility('busy')} />
        <Chip text="Just me" on={visibility === 'private'} onPress={() => setVisibility('private')} />
      </ChipRow>
      <Note>“Show as busy” is a good start: your partner sees when you are taken, not what you are doing. You can change any event later.</Note>
      {web ? <View style={st.actions}><Button text="Choose the file" onPress={doImport} /></View> : <Note>This works in the web app.</Note>}
      {result ? <Body>{result}</Body> : null}
      <Note>Only upcoming events, repeating ones and the last month are copied. It is a one-time copy, not a live link.</Note>
    </View>
  );
}

const st = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.rule },
  rowTitle: { fontFamily: fonts.display, fontSize: 21, lineHeight: 26, color: colors.cream },
  rowSub: { fontFamily: fonts.italic, fontSize: 15, lineHeight: 20, color: colors.creamSoft, marginTop: 2 },
  linkRow: { paddingVertical: 12, borderTopWidth: 1, borderColor: colors.rule, minHeight: 56 },
  linkTitle: { fontFamily: fonts.display, fontSize: 21, color: colors.goldBright },
  linkSub: { fontFamily: fonts.italic, fontSize: 15, color: colors.creamSoft, marginTop: 2 },
  detailLine: { flexDirection: 'row', alignItems: 'center' },
  detailText: { fontFamily: fonts.display, fontSize: 22, color: colors.cream },
  link: { fontFamily: fonts.italic, fontSize: 17, color: colors.ember, marginTop: 6 },
  ask: { fontFamily: fonts.body, fontSize: 17, color: colors.cream },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  stepLabel: { fontFamily: fonts.body, fontSize: 18, color: colors.cream, flex: 1 },
  plan: { fontFamily: fonts.italic, fontSize: 16, color: colors.ember, paddingLeft: 8 },
});
