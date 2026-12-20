import React, { useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { todayYMD, YMD } from './src/calendar';
import { Section } from './src/content';
import { CalendarScreen, SectionScreen, SectionsScreen, TodayScreen } from './src/screens';
import { colors, serif } from './src/theme';

type Tab = 'today' | 'sections' | 'calendar';

// On the web preview, ?tab=sections or ?tab=calendar opens that tab directly.
function initialTab(): Tab {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 'today';
  const t = new URLSearchParams(window.location.search).get('tab');
  return t === 'sections' || t === 'calendar' ? t : 'today';
}

export default function App() {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [date, setDate] = useState<YMD>(todayYMD());
  const [section, setSection] = useState<Section | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);

  const go = (t: Tab) => {
    setTab(t);
    if (t === 'sections') setSection(null);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={st.root} edges={['top', 'left', 'right']}>
        <StatusBar style="dark" />
        <View style={st.header}>
          <Text style={st.brand}>同行 · Walking Together</Text>
        </View>
        <ScrollView ref={scroll} contentContainerStyle={st.content}>
          <View style={st.inner}>
            {tab === 'today' && <TodayScreen date={date} setDate={setDate} />}
            {tab === 'sections' && (section ? <SectionScreen section={section} back={() => setSection(null)} /> : <SectionsScreen open={(x) => { setSection(x); scroll.current?.scrollTo({ y: 0, animated: false }); }} />)}
            {tab === 'calendar' && <CalendarScreen pick={(d) => { setDate(d); go('today'); }} />}
          </View>
        </ScrollView>
        <SafeAreaView edges={['bottom']} style={st.tabBar}>
          <View style={st.tabs}>
            {([['today', 'Today', '☩'], ['sections', 'Sections', '❦'], ['calendar', 'Calendar', '◷']] as [Tab, string, string][]).map(([k, label, icon]) => (
              <Pressable key={k} style={st.tab} onPress={() => go(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}>
                <Text style={[st.tabIcon, tab === k && st.tabOn]}>{icon}</Text>
                <Text style={[st.tabLabel, tab === k && st.tabOn]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </SafeAreaView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  header: { alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  brand: { fontFamily: serif, fontSize: 18, color: colors.wine, letterSpacing: 0.5 },
  content: { padding: 16, paddingBottom: 32 },
  inner: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  tabBar: { backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.line },
  tabs: { flexDirection: 'row', maxWidth: 640, width: '100%', alignSelf: 'center' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  tabIcon: { fontSize: 20, color: colors.muted },
  tabLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
  tabOn: { color: colors.wine, fontWeight: '700' },
});
