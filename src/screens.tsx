import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addDays, DayInfo, dayInfo, fmt, gregorianToJDN, MONTHS, todayYMD, WEEKDAYS, YMD } from './calendar';
import { clock, currentHour, Hour, HOURS, TRISAGION } from './hours';
import { journeyDayFor, JOURNEYS, Journey } from './journeys';
import { JourneyRows, JourneyStation } from './journey-view';
import { NamesPage, NamesToPray, useNames, useNamesInPrayer } from './names';
import { JesusPrayer } from './rope';
import { BeforeSleep } from './compline';
import { bulletinSummary, PrayerBulletin, usePrayerRequests } from './bulletin';
import { ReadingTogether, useReadingPlans } from './reading-plans';
import { Journal, useJournal } from './journal';
import { Invitation, invitationFor, invitationTitle } from './invitations';
import { Books, booksSummary, useBooks } from './books';
import { MusicPage } from './music';
import { bookByName } from './bible-books';
import { fmtISO, todayISO as fmtToday } from './store';
import { SharePage, sharingSummary } from './share';
import { OurCalendar } from './our-calendar/calendar-view';
import { LogStart, OurStory, storySummary } from './our-calendar/story';
import { TodaysMoment, MomentNudgeSetting } from './our-calendar/moment';
import { locationSummary, WhereWeAre } from './our-calendar/location';
import { LookingBack } from './our-calendar/insights';
import { useCalendar, useCouple, useLocations, useMemories } from './our-calendar/data';
import { calendarSummary } from './our-calendar/summary';
import { useSharing } from './sync/sync';
import { readingsFor, Reading } from './readings';
import { DailyEpistleGospel } from './lectionary-view';
import { RemindersSettings } from './reminders-view';
import { EntryView, GuideView, LibraryItem, SaintBody, SaintView, SectionItems, TimelineView } from './library-view';
import { MORE_THEMES, saintsFor, Section, sectionTitle, SECTIONS, THEMES_SECTION, WEEKDAY_REFLECTIONS } from './content';
import { BackButton, Body, Label, Note, PageHead, Panel, Passage, Reveal, Station, TextLink, Title, TrisagionPrayers } from './components';
import { CandleGlow, Halo, OrthodoxCross, Rule, SeasonMotif } from './ornaments';
import { colors, fonts, glow, type } from './theme';
import { useLook } from './season-art';
import { lookFor, LookKey } from './season-look';

function useNow(): Date {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const Prayers = () => <TrisagionPrayers />;

const CLOSING = TRISAGION[TRISAGION.length - 1];

/** Looks that belong to a Church season or feast (not just the time of year). */
const CHURCH_LOOKS: LookKey[] = ['advent', 'nativity', 'theophany', 'lent', 'holyweek', 'pascha', 'pentecost', 'transfiguration'];

/** The coloured line under calendar days, explained: one entry per Church season in the month. */
function SeasonKey({ days }: { days: YMD[] }) {
  const seen = new Map<string, { title: string; accent: string }>();
  for (const d of days) {
    const look = lookFor(dayInfo(d));
    if (CHURCH_LOOKS.includes(look.key) && !seen.has(look.key)) seen.set(look.key, { title: look.title, accent: look.accent });
  }
  if (!seen.size) return null;
  return (
    <View style={st.seasonKey}>
      {[...seen.entries()].map(([k, v]) => (
        <View key={k} style={st.seasonKeyItem}>
          <View style={[st.seasonKeyLine, { backgroundColor: v.accent }]} />
          <Text style={[st.seasonKeyText, { color: v.accent }]}>{v.title}</Text>
        </View>
      ))}
    </View>
  );
}

/* ------------------------------ Today ------------------------------ */

export function TodayScreen({ date, setDate, openCalendar, openJourney, openInvitation, openMoments }: { date: YMD; setDate: (d: YMD) => void; openCalendar: () => void; openJourney: (j: Journey, day: number) => void; openInvitation: (inv: Invitation) => void; openMoments?: () => void }) {
  const now = useNow();
  const day = dayInfo(date);
  const isToday = gregorianToJDN(date) === gregorianToJDN(todayYMD(now));
  const hour = currentHour(now);
  const saints = saintsFor(day.julian.m, day.julian.d);
  const reflection = WEEKDAY_REFLECTIONS[day.weekday];
  const accent = useLook().accent;
  const journey = journeyDayFor(day);
  const invitation = invitationFor(day);
  const { items: names } = useNames();
  const [namesInPrayer] = useNamesInPrayer();

  return (
    <View>
      <DateHeading day={day} isToday={isToday} accent={accent} onMove={(n) => setDate(addDays(date, n))} onCalendar={openCalendar} />
      {!isToday ? <TextLink center text="Return to today" onPress={() => setDate(todayYMD())} /> : null}
      <Rule color={accent} spacing={22} />

      <Panel>
        <Label center>Prayer of the Hour</Label>
        <Title center>{hour.name}</Title>
        <Text style={st.hourTime}>{clock(hour.from)} – {clock(hour.to)}</Text>
        <Body center>{hour.theme}</Body>
        <Reveal closed="Begin with the opening prayers" open="Close the opening prayers">
          <Prayers />
        </Reveal>
        {namesInPrayer && names.length ? (
          <Reveal closed="Remember the names" open="Close the names">
            <NamesToPray />
          </Reveal>
        ) : null}
        <Passage book="Psalms" ch={hour.featured} heading={`Psalm ${hour.featured}`} preview={3} more="Read the whole psalm" listen />
      </Panel>

      {isToday ? <TodaysMoment quiet open={openMoments} /> : null}

      <Rule mark="diamond" />

      {journey ? (
        <>
          <JourneyStation journey={journey.journey} day={journey.day} onBrowse={() => openJourney(journey.journey, journey.day.day)} />
          <Rule mark="diamond" />
        </>
      ) : null}

      <View style={{ alignItems: 'center' }}>
        <Halo />
        <Label center>Commemorated today</Label>
        {saints.length ? (
          saints.map((x) => (
            <View key={x.name} style={{ marginBottom: 8, alignItems: 'center' }}>
              <Title center>{x.name}</Title>
              <Body center>{x.line}</Body>
              {x.saint ? (
                <View style={{ alignSelf: 'stretch' }}>
                  <Reveal closed="Read the life" open="Close the life">
                    <SaintBody saint={x.saint} />
                  </Reveal>
                </View>
              ) : null}
            </View>
          ))
        ) : (
          <Body center soft italic>The saints of {fmt(day.julian, false)} are still being written.</Body>
        )}
      </View>

      <Rule mark="diamond" />

      <Station label="The readings">
        <DailyEpistleGospel day={day} />
        {readingsFor(day).map((r) => (
          <ReadingBlock key={r.title} reading={r} />
        ))}
      </Station>

      <Rule mark="diamond" />

      <Station label="Reflection" title={reflection.theme}>
        <Body>{reflection.text}</Body>
      </Station>

      {invitation ? (
        <>
          <Rule mark="diamond" />
          <Station label="Going deeper" title={invitationTitle(invitation)}>
            <Body soft italic>{invitation.why}</Body>
            {invitation.kind === 'entry' && invitation.entry ? <Body>{invitation.entry.short_answer}</Body> : invitation.guide ? <Body>{invitation.guide.intro}</Body> : null}
            <TextLink text={invitation.kind === 'guide' ? 'Open the guide' : 'Read it together'} onPress={() => openInvitation(invitation)} />
          </Station>
        </>
      ) : null}

      <View style={st.closing}>
        <OrthodoxCross size={30} color={colors.ember} weight={1.3} />
        <Text style={st.closingText}>{CLOSING}</Text>
      </View>

      <Text style={st.colophon}>
        Scripture: the Modern Brenton Septuagint (Brenton’s 1844 translation, updated, in modern English; CC0) and the World English Bible (public domain). Readings follow the Russian Orthodox lectionary. Saints come from the Library and a few sample entries.
      </Text>
    </View>
  );
}

function DateHeading({ day, isToday, accent, onMove, onCalendar }: { day: DayInfo; isToday: boolean; accent: string; onMove: (n: number) => void; onCalendar: () => void }) {
  return (
    <View style={st.dateRow}>
      <View style={st.dateGlow} pointerEvents="none">
        <CandleGlow strength={1.3} cy="50%" />
      </View>
      <Arrow dir="‹" label="Previous day" onPress={() => onMove(-1)} />
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Pressable
          onPress={onCalendar}
          accessibilityRole="button"
          accessibilityLabel={`${WEEKDAYS[day.weekday]}, ${fmt(day.julian, false)} Old Calendar, civil date ${fmt(day.gregorian)}. Open the calendar`}
          style={({ pressed }) => [{ alignItems: 'center' }, pressed && { opacity: 0.6 }]}
        >
          <Label center color={colors.creamSoft}>{WEEKDAYS[day.weekday]}{isToday ? ' · Today' : ''}</Label>
          <Text style={st.julian} accessibilityRole="header">{fmt(day.julian, false)}</Text>
          <Text style={st.civil}>Old Calendar · civil date {fmt(day.gregorian)}</Text>
        </Pressable>
        {day.season ? (
          <View style={st.seasonRow}>
            <OrthodoxCross size={14} color={accent} weight={1.5} />
            <Text style={[st.season, { color: accent }]}>{day.season}</Text>
          </View>
        ) : null}
      </View>
      <Arrow dir="›" label="Next day" onPress={() => onMove(1)} />
    </View>
  );
}

function Arrow({ dir, label, onPress }: { dir: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [st.arrowBtn, pressed && { opacity: 0.5 }]}>
      <Text style={st.arrow}>{dir}</Text>
    </Pressable>
  );
}

/** One reading of the interim plan: the first chapter shown, the rest behind a reveal. */
function ReadingBlock({ reading }: { reading: Reading }) {
  const [first, ...rest] = reading.chapters;
  const psalm = reading.book === 'Psalms';
  return (
    <View style={{ marginBottom: 18 }}>
      <Title>{reading.title}</Title>
      <Text style={st.subtitle}>{reading.subtitle}</Text>
      <Passage
        book={reading.book}
        ch={first}
        heading={psalm && rest.length ? `Psalm ${first}` : undefined}
        preview={4}
        more={psalm ? 'Read the whole psalm' : 'Read the whole chapter'}
      />
      {rest.length ? (
        <Reveal closed={`Continue the kathisma: Psalms ${rest[0]}–${rest[rest.length - 1]}`} open="Close the kathisma">
          {rest.map((c) => (
            <Passage key={c} book={reading.book} ch={c} heading={`Psalm ${c}`} />
          ))}
        </Reveal>
      ) : null}
    </View>
  );
}

/* ------------------------------- Pray ------------------------------ */

export type PrayPage = 'hours' | 'rope' | 'sleep' | 'names' | 'music';
export const PRAY_PAGES: PrayPage[] = ['hours', 'rope', 'sleep', 'names', 'music'];

export function PrayScreen({ page, open, top }: { page: PrayPage | null; open: (p: PrayPage | null) => void; top: () => void }) {
  const now = useNow();
  const current = currentHour(now);
  const { items: names } = useNames();
  const back = <BackButton text="Pray" onPress={() => open(null)} />;

  if (page === 'hours') return <View>{back}<HoursPage /></View>;
  if (page === 'rope') return <View>{back}<View style={{ marginTop: 6 }}><JesusPrayer /></View></View>;
  if (page === 'sleep') {
    return (
      <View>
        {back}
        <View style={{ marginTop: 10 }}><BeforeSleep openRope={() => open('rope')} /></View>
        <View style={{ marginTop: 30 }}>{back}</View>
      </View>
    );
  }
  if (page === 'music') return <MusicPage top={top} exit={() => open(null)} />;
  if (page === 'names') return <View>{back}<View style={{ marginTop: 10 }}><NamesPage /></View></View>;

  const evening = now.getHours() >= 20 || now.getHours() < 3;
  const living = names.filter((n) => n.kind === 'living').length;
  const departed = names.length - living;
  return (
    <View>
      <View style={{ alignItems: 'center' }}>
        <View style={{ marginBottom: 8 }}>
          <SeasonMotif day={dayInfo(todayYMD(now))} size={44} opacity={0.7} />
        </View>
        <PageHead label="Pray" title="Prayer through the day" sub="The hours of the Church, the prayer of the heart, and the names we carry." />
      </View>
      <Rule />
      <PrayRow first title="The hours" sub={`Now: ${current.name} · ${clock(current.from)} – ${clock(current.to)}`} onPress={() => open('hours')} />
      <PrayRow title="The Jesus Prayer" sub="With a prayer rope and a quiet timer" onPress={() => open('rope')} />
      <PrayRow title="Before sleep" sub="Small Compline, simply, at the end of the day" now={evening} onPress={() => open('sleep')} />
      <PrayRow
        title="The names"
        sub={names.length ? `${living} for health and salvation · ${departed} for the repose` : 'For health and salvation · for the repose of'}
        onPress={() => open('names')}
      />
      <PrayRow title="Music & hymns" sub="Chant and sacred song to pray with, and a hymnal in English, German and Dutch" onPress={() => open('music')} />

      <Rule mark="diamond" />

      <Station label="Reminders">
        <RemindersSettings />
      </Station>
    </View>
  );
}

function PrayRow({ title, sub, onPress, first, now }: { title: string; sub: string; onPress: () => void; first?: boolean; now?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${sub}`}
      style={({ pressed }) => [st.libRow, first && { borderTopWidth: 1 }, pressed && { backgroundColor: colors.panel }]}
    >
      <View style={{ width: 30, alignItems: 'flex-start' }}>
        {now ? <OrthodoxCross size={18} color={colors.ember} weight={1.5} /> : <View style={st.hourDot} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={st.prayTitle}>{title}</Text>
        <Text style={st.meaning}>{sub}</Text>
      </View>
      <Text style={st.chev}>›</Text>
    </Pressable>
  );
}

/** The eight hours of the day and the opening prayers. */
function HoursPage() {
  const now = useNow();
  const current = currentHour(now);
  const [open, setOpen] = useState<string | null>(current.key);

  return (
    <View>
      <View style={{ alignItems: 'center', marginTop: 10 }}>
        <Label center>The Hours</Label>
        <Text style={st.pageTitle} accessibilityRole="header">The hours of the day</Text>
        <Body center soft italic>The Church sanctifies the day with a cycle of prayer. Choose an hour to pray its psalm.</Body>
      </View>
      <Rule />

      {HOURS.map((h) => (
        <HourRow key={h.key} hour={h} isNow={h.key === current.key} open={open === h.key} toggle={() => setOpen(open === h.key ? null : h.key)} />
      ))}

      <Rule mark="diamond" />

      <Station label="Opening prayers" title="The Trisagion prayers">
        <Body soft italic>Said at the beginning of every hour, and whenever we pray alone.</Body>
        <Prayers />
      </Station>
    </View>
  );
}

function HourRow({ hour, isNow, open, toggle }: { hour: Hour; isNow: boolean; open: boolean; toggle: () => void }) {
  return (
    <View style={st.hourRow}>
      <Pressable onPress={toggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ pressed }) => [st.hourHead, pressed && { opacity: 0.6 }]}>
        <View style={{ width: 26, alignItems: 'center' }}>
          {isNow ? <OrthodoxCross size={18} color={colors.ember} weight={1.5} /> : <View style={st.hourDot} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[st.hourName, isNow && { color: colors.ember }]}>{hour.name}</Text>
          <Text style={st.hourMeta}>{clock(hour.from)} – {clock(hour.to)}{isNow ? ' · now' : ''}</Text>
        </View>
        <Text style={st.chev}>{open ? '–' : '+'}</Text>
      </Pressable>
      {open ? (
        <View style={{ paddingLeft: 26, paddingBottom: 14 }}>
          <Body>{hour.theme}</Body>
          <Note>Psalms of this hour: {hour.psalms.join(', ')} (Septuagint numbering)</Note>
          <Passage book="Psalms" ch={hour.featured} heading={`Psalm ${hour.featured}`} preview={4} more="Read the whole psalm" listen />
        </View>
      ) : null}
    </View>
  );
}

/* ----------------------------- Library ----------------------------- */

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

function meaningLine(x: Section): string {
  return `${x.romanisation ? `${x.romanisation} · ` : ''}“${x.meaning}”`;
}

/** The title in its "Word – English title" form, with the word set large. */
function SectionTitleText({ section, size }: { section: Section; size: number }) {
  return (
    <Text accessibilityLabel={section.word ? sectionTitle(section) : section.title}>
      {section.word ? <Text style={[st.word, { fontSize: size, lineHeight: size * 1.2 }]}>{section.word}</Text> : null}
      <Text style={[st.wordEn, !section.word && { fontSize: size * 0.8 }]}>{section.word ? ' – ' : ''}{section.title}</Text>
    </Text>
  );
}

export function LibraryScreen({ open, openJourney }: { open: (s: Section) => void; openJourney: (j: Journey) => void }) {
  return (
    <View>
      <View style={{ alignItems: 'center' }}>
        <Label center>The Library</Label>
        <Text style={st.pageTitle} accessibilityRole="header">Read and go deeper</Text>
      </View>
      <Rule />
      {SECTIONS.map((x, i) => (
        <Pressable
          key={x.key}
          onPress={() => open(x)}
          accessibilityRole="button"
          accessibilityLabel={`${sectionTitle(x)}. ${x.meaning}`}
          style={({ pressed }) => [st.libRow, i === 0 && { borderTopWidth: 1 }, pressed && { backgroundColor: colors.panel }]}
        >
          <Text style={st.numeral}>{NUMERALS[i]}</Text>
          <View style={{ flex: 1 }}>
            <SectionTitleText section={x} size={26} />
            <Text style={st.meaning}>{meaningLine(x)}</Text>
          </View>
          <Text style={st.chev}>›</Text>
        </Pressable>
      ))}
      <Pressable
        onPress={() => open(THEMES_SECTION)}
        accessibilityRole="button"
        style={({ pressed }) => [st.libRow, { marginTop: 18, borderTopWidth: 1 }, pressed && { backgroundColor: colors.panel }]}
      >
        <Text style={st.numeral}>+</Text>
        <View style={{ flex: 1 }}>
          <Text style={st.wordEn}>{THEMES_SECTION.title}</Text>
          <Text style={st.meaning}>{MORE_THEMES.join(' · ')}</Text>
        </View>
        <Text style={st.chev}>›</Text>
      </Pressable>

      <View style={{ marginTop: 36 }}>
        <Label>Journeys through the seasons</Label>
        <Body soft italic>A short reflection, reading and practice for each day of the fasts.</Body>
        <View style={{ marginTop: 12 }}>
          <JourneyRows journeys={JOURNEYS} open={openJourney} />
        </View>
      </View>
    </View>
  );
}

/* ----------------------------- Together ---------------------------- */

export type TogetherPage = 'calendar' | 'story' | 'moment' | 'where' | 'looking' | 'bulletin' | 'reading' | 'books' | 'journal' | 'share';
export const TOGETHER_PAGES: TogetherPage[] = ['calendar', 'story', 'moment', 'where', 'looking', 'bulletin', 'reading', 'books', 'journal', 'share'];

export function TogetherScreen({ page, open, top }: { page: TogetherPage | null; open: (p: TogetherPage | null) => void; top: () => void }) {
  const { items: requests } = usePrayerRequests();
  const { items: plans } = useReadingPlans();
  const { items: journal } = useJournal();
  const { items: books } = useBooks();
  const sharing = useSharing();
  const cal = useCalendar();
  const { items: memories } = useMemories();
  const { info: couple } = useCouple();
  const { items: places } = useLocations();
  const [logStart, setLogStart] = useState<LogStart | null>(null);
  const back = <BackButton text="Together" onPress={() => open(null)} />;

  if (page === 'calendar') return <OurCalendar top={top} exit={() => open(null)} logDate={(ev, day) => { setLogStart({ ev, day }); open('story'); }} />;
  if (page === 'story') return <OurStory key={logStart ? `${logStart.ev.id}-${logStart.day}` : 'story'} top={top} start={logStart} exit={() => { setLogStart(null); open(null); }} />;
  if (page === 'moment') {
    return (
      <View>
        {back}
        <View style={{ marginTop: 10 }}><PageHead label="Together" title="Today’s moment" sub="Once a day, at a surprise time, a photo of whatever is in front of you, just for each other." /></View>
        <Rule spacing={18} />
        <TodaysMoment open={() => open('story')} />
        <MomentNudgeSetting />
      </View>
    );
  }
  if (page === 'where') return <WhereWeAre exit={() => open(null)} />;
  if (page === 'looking') return <LookingBack exit={() => open(null)} />;

  if (page === 'bulletin') return <View>{back}<View style={{ marginTop: 10 }}><PrayerBulletin /></View></View>;
  if (page === 'reading') return <ReadingTogether top={top} exit={() => open(null)} />;
  if (page === 'books') return <Books top={top} exit={() => open(null)} />;
  if (page === 'journal') return <View>{back}<View style={{ marginTop: 10 }}><Journal /></View></View>;
  if (page === 'share') return <View>{back}<View style={{ marginTop: 10 }}><SharePage /></View></View>;

  const firstPlan = plans[0];
  const firstBook = firstPlan ? bookByName(firstPlan.book) : undefined;
  let planLine = 'A book of the Bible, a chapter at a time';
  if (firstPlan && firstBook) {
    let next = 0;
    for (let c = 1; c <= firstBook.chapters; c++) if (!firstPlan.read[c]) { next = c; break; }
    planLine = `${firstBook.name}: ${next ? `next up, chapter ${next}` : 'finished'}${plans.length > 1 ? ` · ${plans.length} plans` : ''}`;
  }
  const lastEntry = [...journal].sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <View>
      <PageHead label="Together" title="Walking together" sub="“Where two or three are gathered together in my name, there I am in the middle of them.” (Matthew 18:20)" />
      <Rule />
      <Label>Our life</Label>
      <PrayRow first title="Our calendar" sub={calendarSummary(cal.events, cal.me)} onPress={() => open('calendar')} />
      <PrayRow title="Our story" sub={storySummary(memories, couple.togetherSince, fmtToday())} onPress={() => open('story')} />
      <PrayRow title="Today’s moment" sub="A photo a day, at a surprise time, just for the two of you" onPress={() => open('moment')} />
      <PrayRow title="Where we are" sub={locationSummary(places, sharing.me, sharing.partnerName)} onPress={() => open('where')} />
      <PrayRow title="Looking back" sub="How your time went, gently: no streaks, no scores" onPress={() => open('looking')} />
      <View style={{ marginTop: 26 }}><Label>Our faith</Label></View>
      <PrayRow first title="Prayer bulletin" sub={bulletinSummary(requests)} onPress={() => open('bulletin')} />
      <PrayRow title="Reading together" sub={planLine} onPress={() => open('reading')} />
      <PrayRow title="Books" sub={booksSummary(books)} onPress={() => open('books')} />
      <PrayRow title="Journal" sub={lastEntry ? `${journal.length} ${journal.length === 1 ? 'entry' : 'entries'} · last on ${fmtISO(lastEntry.date)}` : 'Short dated entries, kept private'} onPress={() => open('journal')} />
      <PrayRow title="Share with your partner" sub={sharingSummary(sharing)} onPress={() => open('share')} />
      <View style={{ marginTop: 8 }}><Note center>{sharing.status === 'linked' ? 'The journal and anything marked “just me” stay on this phone. Everything else here is shared.' : 'Everything here is kept on this device.'}</Note></View>
    </View>
  );
}

export function SectionScreen({ section, back, top, initialItem = null }: { section: Section; back: () => void; top: () => void; initialItem?: LibraryItem | null }) {
  const [item, setItem] = useState<LibraryItem | null>(initialItem);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setItem(null);
  }, [section.key]);
  if (item) {
    return (
      <View>
        <BackButton text={section.title} onPress={() => { setItem(null); top(); }} />
        {item.kind === 'entry' && <EntryView entry={item.entry} />}
        {item.kind === 'guide' && <GuideView guide={item.guide} />}
        {item.kind === 'saint' && <SaintView saint={item.saint} />}
        {item.kind === 'timeline' && <TimelineView />}
        <View style={{ marginTop: 34 }}>
          <BackButton text={section.title} onPress={() => { setItem(null); top(); }} />
        </View>
      </View>
    );
  }
  return (
    <View>
      <BackButton text="Library" onPress={back} />
      <View style={{ alignItems: 'center', marginTop: 16 }}>
        <Text style={{ textAlign: 'center' }} accessibilityRole="header">
          <SectionTitleText section={section} size={36} />
        </Text>
        <Text style={[st.meaning, { textAlign: 'center' }]}>{meaningLine(section)}</Text>
      </View>
      <Rule />
      <Body>{section.intro}</Body>
      <SectionItems sectionKey={section.key} open={(x) => { setItem(x); top(); }} />
    </View>
  );
}

/* ----------------------------- Calendar ---------------------------- */

export function CalendarScreen({ pick }: { pick: (d: YMD) => void }) {
  const t = todayYMD();
  const [ym, setYm] = useState({ y: t.y, m: t.m });
  const first: YMD = { y: ym.y, m: ym.m, d: 1 };
  const firstInfo = dayInfo(first);
  const daysInMonth = new Date(ym.y, ym.m, 0).getDate();
  const cells: (YMD | null)[] = [...Array(firstInfo.weekday).fill(null)];
  for (let d = 1; d <= daysInMonth; d++) cells.push({ y: ym.y, m: ym.m, d });
  while (cells.length % 7) cells.push(null);
  const move = (n: number) => {
    const m0 = ym.m - 1 + n;
    setYm({ y: ym.y + Math.floor(m0 / 12), m: ((m0 % 12) + 12) % 12 + 1 });
  };

  return (
    <View>
      <View style={st.dateRow}>
        <Arrow dir="‹" label="Previous month" onPress={() => move(-1)} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Label center color={colors.creamSoft}>The Calendar</Label>
          <Text style={st.pageTitle} accessibilityRole="header">{MONTHS[ym.m - 1]} {ym.y}</Text>
        </View>
        <Arrow dir="›" label="Next month" onPress={() => move(1)} />
      </View>
      <Rule spacing={18} />
      <View style={st.grid}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => (
          <Text key={i} style={st.gridHead}>{w}</Text>
        ))}
        {cells.map((c, i) => {
          if (!c) return <View key={i} style={st.cell} />;
          const info = dayInfo(c);
          const today = c.d === t.d && c.m === t.m && c.y === t.y;
          const feast = saintsFor(info.julian.m, info.julian.d).length > 0;
          const look = lookFor(info);
          const churchSeason = CHURCH_LOOKS.includes(look.key);
          return (
            <Pressable
              key={i}
              style={({ pressed }) => [st.cell, today && st.cellToday, pressed && { opacity: 0.6 }]}
              onPress={() => pick(c)}
              accessibilityRole="button"
              accessibilityLabel={`${fmt(c)}, Old Calendar ${fmt(info.julian)}${feast ? ', a saint is commemorated' : ''}`}
            >
              <Text style={[st.cellG, info.weekday === 0 && { color: colors.ember }]}>{c.d}</Text>
              <Text style={st.cellJ}>{info.julian.d}</Text>
              <View style={{ height: 12, justifyContent: 'center' }}>
                {feast ? <OrthodoxCross size={10} color={colors.goldText} weight={2} /> : null}
              </View>
              <View style={[st.cellSeason, churchSeason && { backgroundColor: look.accent }]} />
            </Pressable>
          );
        })}
      </View>
      <SeasonKey days={cells.filter((c): c is YMD => !!c)} />
      <Note center>Large number: civil date. Small number: Old Calendar. A small cross marks a saint in this preview. Tap a day to open it.</Note>
      <Rule mark="diamond" />
      <Station label={`Pascha ${ym.y}`}>
        <Text style={st.paschaDate}>{fmt(dayInfo({ y: ym.y, m: 4, d: 1 }).pascha)}</Text>
        <Note>The Old Calendar is 13 days behind the civil calendar until 2100.</Note>
      </Station>
    </View>
  );
}

/* ------------------------------ Styles ----------------------------- */

const st = StyleSheet.create({
  dateRow: { flexDirection: 'row', alignItems: 'center' },
  dateGlow: { position: 'absolute', left: -22, right: -22, top: -24, bottom: -16 },
  arrowBtn: { width: 44, height: 64, alignItems: 'center', justifyContent: 'center' },
  arrow: { fontFamily: fonts.body, fontSize: 38, color: colors.ember, marginTop: -6 },
  julian: { fontFamily: fonts.display, fontSize: type.display + 4, lineHeight: 46, color: colors.goldBright, ...glow },
  civil: { fontFamily: fonts.italic, fontSize: 16, color: colors.creamSoft, marginTop: 2, textAlign: 'center' },
  seasonRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  season: { fontFamily: fonts.caps, fontSize: 13, letterSpacing: 1.6, marginLeft: 8 },
  hourTime: { fontFamily: fonts.italic, fontSize: 16, color: colors.creamSoft, textAlign: 'center', marginBottom: 8 },
  subtitle: { fontFamily: fonts.italic, fontSize: 16, color: colors.creamSoft },
  prayer: { fontFamily: fonts.body, fontSize: type.body, lineHeight: 26, color: colors.cream, marginBottom: 12 },
  rubric: { fontFamily: fonts.italic, color: colors.ember, fontSize: 15 },
  closing: { alignItems: 'center', marginTop: 44, paddingHorizontal: 12 },
  closingText: { fontFamily: fonts.displayItalic, fontSize: 22, lineHeight: 30, color: colors.ember, textAlign: 'center', marginTop: 14 },
  colophon: { fontFamily: fonts.italic, fontSize: 13, lineHeight: 19, color: colors.creamSoft, textAlign: 'center', marginTop: 40, opacity: 0.9 },
  pageTitle: { fontFamily: fonts.display, fontSize: 32, lineHeight: 40, color: colors.goldBright, textAlign: 'center', marginBottom: 6, ...glow },
  hourRow: { borderBottomWidth: 1, borderBottomColor: colors.rule },
  hourHead: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 8 },
  hourDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.gold },
  hourName: { fontFamily: fonts.display, fontSize: 23, color: colors.cream },
  prayTitle: { fontFamily: fonts.display, fontSize: 24, lineHeight: 29, color: colors.goldBright },
  hourMeta: { fontFamily: fonts.italic, fontSize: 15, color: colors.creamSoft },
  chev: { fontFamily: fonts.body, fontSize: 28, color: colors.gold, paddingLeft: 10 },
  libRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderColor: colors.rule, minHeight: 72 },
  numeral: { fontFamily: fonts.caps, fontSize: 13, color: colors.goldText, width: 40, letterSpacing: 1 },
  word: { fontFamily: fonts.display, color: colors.goldBright },
  wordEn: { fontFamily: fonts.body, fontSize: 18, color: colors.ember },
  meaning: { fontFamily: fonts.italic, fontSize: 15, color: colors.creamSoft, marginTop: 4 },
  plannedRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  plannedMark: { width: 6, height: 6, backgroundColor: colors.gold, transform: [{ rotate: '45deg' }], marginRight: 14 },
  planned: { flex: 1, fontFamily: fonts.body, fontSize: type.body, lineHeight: 24, color: colors.cream },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  gridHead: { width: `${100 / 7}%`, textAlign: 'center', fontFamily: fonts.caps, fontSize: 12, color: colors.creamSoft, paddingVertical: 8 },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingTop: 6, paddingBottom: 2, minHeight: 58 },
  cellSeason: { width: 18, height: 2, borderRadius: 1, marginTop: 2, opacity: 0.9 },
  seasonKey: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 10, marginBottom: 2 },
  seasonKeyItem: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 9, marginVertical: 3 },
  seasonKeyLine: { width: 18, height: 2, borderRadius: 1, marginRight: 7 },
  seasonKeyText: { fontFamily: fonts.italic, fontSize: 14.5 },
  cellToday: { backgroundColor: colors.goldLeaf, borderWidth: 1, borderColor: colors.gold },
  cellG: { fontFamily: fonts.bodyMedium, fontSize: 19, color: colors.cream },
  cellJ: { fontFamily: fonts.body, fontSize: 12, color: colors.ember, marginTop: -2 },
  paschaDate: { fontFamily: fonts.display, fontSize: 26, color: colors.goldBright },
});
