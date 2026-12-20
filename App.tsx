import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { refreshReminders } from './src/reminders';
import { useFonts } from 'expo-font';
import { Cinzel_600SemiBold } from '@expo-google-fonts/cinzel/600SemiBold';
import { CormorantGaramond_600SemiBold } from '@expo-google-fonts/cormorant-garamond/600SemiBold';
import { CormorantGaramond_500Medium_Italic } from '@expo-google-fonts/cormorant-garamond/500Medium_Italic';
import { EBGaramond_400Regular } from '@expo-google-fonts/eb-garamond/400Regular';
import { EBGaramond_500Medium } from '@expo-google-fonts/eb-garamond/500Medium';
import { EBGaramond_400Regular_Italic } from '@expo-google-fonts/eb-garamond/400Regular_Italic';
import { todayYMD, YMD } from './src/calendar';
import { Section, SECTIONS } from './src/content';
import { CalendarScreen, LibraryScreen, PrayScreen, SectionScreen, TodayScreen } from './src/screens';
import { TabIcon } from './src/ornaments';
import { colors, fonts, glow } from './src/theme';

type Tab = 'today' | 'pray' | 'library' | 'calendar';

const TABS: { key: Tab; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'pray', label: 'Pray' },
  { key: 'library', label: 'Library' },
  { key: 'calendar', label: 'Calendar' },
];

// On the web preview, ?tab=pray|library|calendar opens that tab directly
// (?tab=sections still opens the Library).
function initialTab(): Tab {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 'today';
  const t = new URLSearchParams(window.location.search).get('tab');
  if (t === 'sections') return 'library';
  return t === 'pray' || t === 'library' || t === 'calendar' ? t : 'today';
}

// On the web preview, ?tab=library&section=<key> opens a section directly.
function initialSection(): Section | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const k = new URLSearchParams(window.location.search).get('section');
  return SECTIONS.find((x) => x.key === k) ?? null;
}

export default function App() {
  const [loaded] = useFonts({
    Cinzel_600SemiBold,
    CormorantGaramond_600SemiBold,
    CormorantGaramond_500Medium_Italic,
    EBGaramond_400Regular,
    EBGaramond_500Medium,
    EBGaramond_400Regular_Italic,
  });
  const [tab, setTab] = useState<Tab>(initialTab);
  const [date, setDate] = useState<YMD>(todayYMD());
  const [section, setSection] = useState<Section | null>(initialSection);
  const scroll = useRef<ScrollViewInstance>(null);
  const fade = useRef(new Animated.Value(1)).current;

  // A gentle fade whenever the page changes.
  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [tab, section, fade]);

  // Keep the next 30 days of daily reminders scheduled.
  useEffect(() => {
    refreshReminders().catch(() => {});
  }, []);

  const top = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const go = (t: Tab) => {
    if (t === tab && t === 'library') setSection(null);
    setTab(t);
    top();
  };

  // Calm dark ground until the fonts are ready.
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.chrome }} />;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={st.root} edges={['top', 'left', 'right']}>
        <StatusBar style="light" />
        <View style={st.header}>
          <Text style={st.brand} accessibilityRole="header">同行 · Walking Together</Text>
        </View>
        <View style={st.headerRule} />
        <ScrollView ref={scroll} style={st.scroll} contentContainerStyle={st.content}>
          <Animated.View style={[st.inner, { opacity: fade }]}>
            {tab === 'today' && <TodayScreen date={date} setDate={setDate} />}
            {tab === 'pray' && <PrayScreen />}
            {tab === 'library' &&
              (section ? (
                <SectionScreen section={section} back={() => { setSection(null); top(); }} top={top} />
              ) : (
                <LibraryScreen open={(x) => { setSection(x); top(); }} />
              ))}
            {tab === 'calendar' && <CalendarScreen pick={(d) => { setDate(d); go('today'); }} />}
          </Animated.View>
        </ScrollView>
        <SafeAreaView edges={['bottom']} style={st.tabBar}>
          <View style={st.tabs} accessibilityRole="tablist">
            {TABS.map(({ key, label }) => {
              const on = tab === key;
              const color = on ? colors.goldBright : colors.onChrome;
              return (
                <Pressable
                  key={key}
                  style={({ pressed }) => [st.tab, pressed && { backgroundColor: colors.chromeSoft }]}
                  onPress={() => go(key)}
                  accessibilityRole="tab"
                  accessibilityLabel={label}
                  accessibilityState={{ selected: on }}
                >
                  <View style={[st.tabMark, on && { backgroundColor: colors.goldBright }]} />
                  <TabIcon name={key} color={color} />
                  <Text style={[st.tabLabel, { color }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.chrome },
  header: { alignItems: 'center', justifyContent: 'center', height: 52 },
  brand: { fontFamily: fonts.caps, fontSize: 15, color: colors.goldBright, letterSpacing: 2, ...glow },
  headerRule: { height: 3, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.gold, backgroundColor: colors.chrome, opacity: 0.8 },
  scroll: { flex: 1, backgroundColor: colors.night },
  content: { paddingHorizontal: 22, paddingTop: 24, paddingBottom: 56 },
  inner: { width: '100%', maxWidth: 600, alignSelf: 'center' },
  tabBar: { backgroundColor: colors.chrome, borderTopWidth: 1, borderTopColor: colors.gold },
  tabs: { flexDirection: 'row', maxWidth: 600, width: '100%', alignSelf: 'center' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 60, paddingBottom: 6 },
  tabMark: { width: 22, height: 2, marginBottom: 6, backgroundColor: 'transparent' },
  tabLabel: { fontFamily: fonts.caps, fontSize: 11, letterSpacing: 1.2, marginTop: 4 },
});
