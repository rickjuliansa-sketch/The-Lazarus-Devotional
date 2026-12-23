import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { refreshReminders } from './src/reminders';
import { KEYS, subscribe } from './src/store';
import { clearOldLocation } from './src/our-calendar/data';
import { sendWaitingPhotos } from './src/our-calendar/photos';
import { sendSchedule } from './src/push';
import { useFonts } from 'expo-font';
import { Cinzel_600SemiBold } from '@expo-google-fonts/cinzel/600SemiBold';
import { CormorantGaramond_600SemiBold } from '@expo-google-fonts/cormorant-garamond/600SemiBold';
import { CormorantGaramond_500Medium_Italic } from '@expo-google-fonts/cormorant-garamond/500Medium_Italic';
import { EBGaramond_400Regular } from '@expo-google-fonts/eb-garamond/400Regular';
import { EBGaramond_500Medium } from '@expo-google-fonts/eb-garamond/500Medium';
import { EBGaramond_400Regular_Italic } from '@expo-google-fonts/eb-garamond/400Regular_Italic';
import { Marcellus_400Regular } from '@expo-google-fonts/marcellus/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { CelestialClock, hourIndex } from './src/office';
import { currentHour } from './src/hours';
import { dayInfo, todayYMD, YMD } from './src/calendar';
import { Section, SECTIONS, THEMES_SECTION } from './src/content';
import { Invitation } from './src/invitations';
import { LibraryItem } from './src/library-view';
import {
  CalendarScreen, LibraryScreen, PRAY_PAGES, PrayPage, PrayScreen, SectionScreen, TodayScreen,
  TOGETHER_PAGES, TogetherPage, TogetherScreen,
} from './src/screens';
import { journeyById } from './src/journeys';
import { JourneyView } from './src/journey-view';
import { stopReading } from './src/speech';
import { NowPlayingBar } from './src/music';
import { TabIcon } from './src/ornaments';
import { colors, fonts, glow } from './src/theme';
import { Look, lookFor, previewOverride } from './src/season-look';
import { SeasonBanner, SeasonContext, SeasonHero, SeasonParticles, SeasonWash } from './src/season-art';

/** "Winter · Nativity Fast": the time of year, then the Church season or the look's title. */
function headerSeason(look: Look, season: string | null): string {
  const second = season ?? look.title;
  return second === look.nature ? look.nature : `${look.nature} · ${second}`;
}

type Tab = 'today' | 'pray' | 'together' | 'library' | 'calendar';

const TABS: { key: Tab; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'pray', label: 'Prayer' },
  { key: 'together', label: 'Together' },
  { key: 'library', label: 'Library' },
  { key: 'calendar', label: 'Calendar' },
];

// Web links open a place directly:
//   ?tab=today|pray|together|library|calendar   (?tab=sections still opens the Library)
//   ?tab=pray&page=hours|rope|sleep|names|music
//   ?tab=together&page=calendar|story|moment|where|looking|bulletin|reading|books|journal|share
//   ?tab=library&section=<key>   ?tab=library&journey=nativity-fast|great-lent|holy-week
function param(name: string): string | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

function initialTab(): Tab {
  const t = param('tab');
  if (t === 'sections') return 'library';
  return TABS.some((x) => x.key === t) ? (t as Tab) : 'today';
}

function initialSection(): Section | null {
  const k = param('section');
  return SECTIONS.find((x) => x.key === k) ?? null;
}

function initialPage<T extends string>(tab: Tab, pages: T[]): T | null {
  const p = param('page');
  return initialTab() === tab && pages.includes(p as T) ? (p as T) : null;
}

type JourneyRef = { id: string; day?: number };
function initialJourney(): JourneyRef | null {
  const id = param('journey');
  return id && journeyById(id) ? { id } : null;
}

export default function App() {
  const [loaded] = useFonts({
    Cinzel_600SemiBold,
    CormorantGaramond_600SemiBold,
    CormorantGaramond_500Medium_Italic,
    EBGaramond_400Regular,
    EBGaramond_500Medium,
    EBGaramond_400Regular_Italic,
    Marcellus_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  const [tab, setTab] = useState<Tab>(initialTab);
  const [date, setDate] = useState<YMD>(todayYMD());
  const [section, setSection] = useState<Section | null>(initialSection);
  const [journey, setJourney] = useState<JourneyRef | null>(initialJourney);
  const [prayPage, setPrayPage] = useState<PrayPage | null>(() => initialPage('pray', PRAY_PAGES));
  const [togetherPage, setTogetherPage] = useState<TogetherPage | null>(() => initialPage('together', TOGETHER_PAGES));
  const scroll = useRef<ScrollViewInstance>(null);
  const [walkRequest, setWalkRequest] = useState<{ at: number; station: number } | null>(null);
  // The whole app wears the look of the day shown on Today (normally today).
  const day = useMemo(() => dayInfo(date), [date]);
  const look = useMemo(() => lookFor(day), [day]);
  const [pageH, setPageH] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;

  // A gentle fade whenever the page changes; any reading aloud stops.
  useEffect(() => {
    stopReading();
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [tab, section, journey, prayPage, togetherPage, fade]);

  // Keep the next 30 days of reminders scheduled, and re-plan them when Our
  // calendar or Our story changes (here or on the partner's phone).
  useEffect(() => {
    refreshReminders().catch(() => {});
    clearOldLocation().catch(() => {});
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        refreshReminders().catch(() => {});
        sendSchedule().catch(() => {});
        sendWaitingPhotos().catch(() => {});
      }, 4000);
    };
    sendSchedule().catch(() => {}); // the web app's next 30 days of reminders, for the sender
    const stops = [KEYS.calendar, KEYS.calendarPrivate, KEYS.memories, KEYS.sharing].map((k) => subscribe(k, later));
    return () => { clearTimeout(timer); stops.forEach((f) => f()); };
  }, []);

  const top = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const go = (t: Tab) => {
    if (t === tab) {
      // Tapping the current tab returns to its first page.
      if (t === 'library') { setSection(null); setJourney(null); }
      if (t === 'pray') setPrayPage(null);
      if (t === 'together') setTogetherPage(null);
    }
    setTab(t);
    top();
  };
  const openPray = (p: PrayPage | null) => { setPrayPage(p); top(); };
  const openTogether = (p: TogetherPage | null) => { setTogetherPage(p); top(); };
  const openJourney = (id: string, day?: number) => { setSection(null); setJourney({ id, day }); setTab('library'); top(); };
  const libJourney = journey ? journeyById(journey.id) : undefined;
  // Open one Library entry or guide straight from Today's "Going deeper".
  const [libItem, setLibItem] = useState<{ key: number; item: LibraryItem } | null>(null);
  const openInvitation = (inv: Invitation) => {
    const sec = SECTIONS.find((x) => x.key === inv.section) ?? (inv.section === THEMES_SECTION.key ? THEMES_SECTION : null);
    if (!sec) return;
    const item: LibraryItem | null = inv.entry ? { kind: 'entry', entry: inv.entry } : inv.guide ? { kind: 'guide', guide: inv.guide } : null;
    setJourney(null);
    setLibItem(item ? { key: Date.now(), item } : null);
    setSection(sec);
    setTab('library');
    top();
  };

  // The Jesus Prayer and Before sleep fill the screen, without header or tabs.
  const focus = tab === 'pray' && (prayPage === 'rope' || prayPage === 'sleep');
  const dim = focus && prayPage === 'sleep';

  // Calm dark ground until the fonts are ready.
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.chrome }} />;

  // A seasonal picture tops each tab's first page.
  const rootPage =
    (tab === 'pray' && !prayPage) || (tab === 'together' && !togetherPage) ||
    (tab === 'library' && !section && !journey) || tab === 'calendar';

  return (
    <SeasonContext.Provider value={look}>
    <SafeAreaProvider>
      <SafeAreaView style={st.root} edges={['top', 'left', 'right']}>
        <StatusBar style="light" />
        {focus ? null : (
          <>
            <View style={st.header}>
              <CelestialClock size={26} hourIndex={hourIndex(currentHour(new Date()))} color={look.gold} />
              <Text style={[st.brand, { color: look.gold }]} accessibilityRole="header">同行 · Walking Together</Text>
            </View>
            <View style={[st.headerRule, { borderColor: look.hairline }]} />
          </>
        )}
        <View style={st.page} onLayout={(e) => setPageH(e.nativeEvent.layout.height)}>
        {dim ? null : <SeasonWash />}
        {dim || focus ? null : <SeasonParticles height={pageH} density={0.35} />}
        <ScrollView ref={scroll} style={[st.scroll, dim && { backgroundColor: colors.chrome }]} contentContainerStyle={st.content}>
          <Animated.View style={[st.inner, { opacity: fade }]}>
            {tab !== 'today' && rootPage && !focus ? <SeasonBanner /> : null}
            {tab === 'today' && (
              <TodayScreen
                date={date}
                setDate={setDate}
                openCalendar={() => go('calendar')}
                openJourney={(j, day) => openJourney(j.id, day)}
                openInvitation={openInvitation}
                openMoments={() => { setTogetherPage('moment'); setTab('together'); top(); }}
                openTogether={() => { setTogetherPage(null); setTab('together'); top(); }}
                walkRequest={walkRequest}
              />
            )}
            {tab === 'pray' && <PrayScreen page={prayPage} open={openPray} top={top} />}
            {tab === 'together' && <TogetherScreen page={togetherPage} open={openTogether} top={top} walkTogether={() => { setWalkRequest({ at: Date.now(), station: 2 }); setTab('today'); top(); }} />}
            {tab === 'library' &&
              (libJourney ? (
                <JourneyView
                  key={`${libJourney.id}-${journey?.day ?? ''}`}
                  journey={libJourney}
                  initialDay={journey?.day}
                  top={top}
                  exit={() => { setJourney(null); top(); }}
                />
              ) : section ? (
                <SectionScreen key={`${section.key}-${libItem?.key ?? ''}`} section={section} initialItem={libItem?.item ?? null} back={() => { setSection(null); setLibItem(null); top(); }} top={top} />
              ) : (
                <LibraryScreen open={(x) => { setLibItem(null); setSection(x); top(); }} openJourney={(j) => openJourney(j.id)} openInvitation={openInvitation} />
              ))}
            {tab === 'calendar' && <CalendarScreen pick={(d) => { setDate(d); go('today'); }} />}
          </Animated.View>
        </ScrollView>
        </View>
        {focus ? null : <NowPlayingBar />}
        {focus ? null : <SafeAreaView edges={['bottom']} style={st.tabBar}>
          <View style={st.tabs} accessibilityRole="tablist">
            {TABS.map(({ key, label }) => {
              const on = tab === key;
              const color = on ? look.gold : colors.onChrome;
              return (
                <Pressable
                  key={key}
                  style={({ pressed }) => [st.tab, pressed && { backgroundColor: colors.chromeSoft }]}
                  onPress={() => go(key)}
                  accessibilityRole="tab"
                  accessibilityLabel={label}
                  accessibilityState={{ selected: on }}
                >
                  <View style={[st.tabMark, on && { backgroundColor: look.gold }]} />
                  <TabIcon name={key} color={color} />
                  <Text style={[st.tabLabel, { color }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>}
      </SafeAreaView>
    </SafeAreaProvider>
    </SeasonContext.Provider>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.chrome },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 54, paddingHorizontal: 16, maxWidth: 640, width: '100%', alignSelf: 'center' },
  seasonLine: { fontFamily: fonts.italic, fontSize: 13, marginLeft: 'auto', flexShrink: 1, opacity: 0.95 },
  brand: { fontFamily: fonts.inscription, fontSize: 16, color: colors.goldBright, letterSpacing: 1 },
  headerRule: { height: 1, borderTopWidth: 1, borderColor: colors.gold },
  page: { flex: 1, backgroundColor: colors.night },
  scroll: { flex: 1, backgroundColor: 'transparent' },
  content: { paddingHorizontal: 22, paddingTop: 24, paddingBottom: 56 },
  inner: { width: '100%', maxWidth: 600, alignSelf: 'center' },
  tabBar: { backgroundColor: colors.chrome, borderTopWidth: 1, borderTopColor: 'rgba(201,164,91,0.35)' },
  tabs: { flexDirection: 'row', maxWidth: 600, width: '100%', alignSelf: 'center' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 60, paddingBottom: 6 },
  tabMark: { width: 22, height: 2, marginBottom: 6, backgroundColor: 'transparent' },
  tabLabel: { fontFamily: fonts.ui, fontSize: 11, marginTop: 4 },
});
