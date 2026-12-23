// Music and the hymnal ("Lobgesang"). Chant and choral recordings from
// Wikimedia Commons, played straight from Commons, and public-domain hymns in
// English, German and Dutch. Music keeps playing while you move around the
// app (for praying with it); a small bar above the tabs shows what is playing.
// Each recording's licence and credit line is shown under it, as CC BY and
// CC BY-SA require. Playback is for the web app; phone builds open Commons.

import React, { useState, useSyncExternalStore } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { BackButton, Body, Chip, ChipRow, Label, Note, PageHead } from './components';
import data from './data/music.json';
import { Rule } from './ornaments';
import { stopReading } from './speech';
import { colors, fonts } from './theme';

export type Track = {
  id: string; title: string; language?: string; tradition?: string; group: string; performer?: string;
  duration_sec?: number; description?: string; license: string; license_url?: string; attribution: string;
  commons_page?: string; mp3?: string; ogg?: string; loop?: boolean;
};
type Version = { lang: string; title: string; author?: string; author_years?: string; translator?: string; translator_years?: string; year?: number; stanzas: string[][]; refrain?: string[]; stanzas_omitted?: string };
type Hymn = { id: string; theme?: string; note?: string; tune: { name?: string; composer?: string; year?: number }; versions: Version[]; melody?: { file: string; plays?: string; credit: string } };

const D = data as unknown as { groups: { id: string; title: string; subtitle: string }[]; tracks: Track[]; hymns: Hymn[] };
export const TRACKS = D.tracks;
const TRACK_BY_ID: Record<string, Track> = Object.fromEntries(TRACKS.map((t) => [t.id, t]));

/* ------------------------------ Player ------------------------------ */

type PlayState = { track: Track | null; playing: boolean; loading: boolean; failed: boolean };
let state: PlayState = { track: null, playing: false, loading: false, failed: false };
const subs = new Set<() => void>();
const set = (patch: Partial<PlayState>) => {
  state = { ...state, ...patch };
  subs.forEach((f) => f());
};
let audio: HTMLAudioElement | null = null;

function el(): HTMLAudioElement | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!audio) {
    audio = new Audio();
    audio.preload = 'none';
    audio.addEventListener('playing', () => set({ playing: true, loading: false, failed: false }));
    audio.addEventListener('pause', () => set({ playing: false }));
    audio.addEventListener('waiting', () => set({ loading: true }));
    audio.addEventListener('ended', () => set({ playing: false }));
    audio.addEventListener('error', () => {
      // The mp3 copy plays everywhere; if it is missing, try the original Ogg file
      // (fine on Android and computers; iPhone cannot play Ogg).
      const t = state.track;
      if (t?.ogg && audio && audio.src !== t.ogg) {
        audio.src = t.ogg;
        audio.play().catch(() => set({ failed: true, loading: false, playing: false }));
      } else set({ failed: true, loading: false, playing: false });
    });
  }
  return audio;
}

function mediaSession(t: Track) {
  try {
    const ms = (navigator as Navigator & { mediaSession?: MediaSession }).mediaSession;
    if (ms && typeof MediaMetadata !== 'undefined') {
      ms.metadata = new MediaMetadata({ title: t.title, artist: t.performer ?? '', album: '同行 · Walking Together' });
      ms.setActionHandler?.('play', () => resumeMusic());
      ms.setActionHandler?.('pause', () => pauseMusic());
    }
  } catch {
    // Lock-screen controls are a nicety only.
  }
}

export function playTrack(t: Track) {
  const a = el();
  if (!a) {
    if (t.commons_page) Linking.openURL(t.commons_page);
    return;
  }
  stopReading();
  if (state.track?.id === t.id && a.src) {
    a.play().catch(() => set({ failed: true }));
    return;
  }
  set({ track: t, playing: false, loading: true, failed: false });
  a.loop = !!t.loop;
  a.src = t.mp3 || t.ogg || '';
  mediaSession(t);
  a.play().catch(() => {
    // play() may be refused before the file loads; the error listener handles real failures.
  });
}
export function pauseMusic() { audio?.pause(); }
export function resumeMusic() { if (audio && state.track) audio.play().catch(() => set({ failed: true })); }
export function stopMusic() {
  if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
  set({ track: null, playing: false, loading: false, failed: false });
}
export function usePlayer(): PlayState {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);
}

const mins = (s?: number) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '');

function PlayIcon({ playing, size = 14 }: { playing: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 14 14">
      {playing ? (
        <>
          <Rect x={3} y={2} width={2.4} height={10} fill={colors.ember} />
          <Rect x={8.6} y={2} width={2.4} height={10} fill={colors.ember} />
        </>
      ) : (
        <Path d="M4 2 L12 7 L4 12 Z" fill={colors.ember} />
      )}
    </Svg>
  );
}

function TrackRow({ t }: { t: Track }) {
  const p = usePlayer();
  const mine = p.track?.id === t.id;
  const playing = mine && p.playing;
  const press = () => (playing ? pauseMusic() : mine ? resumeMusic() : playTrack(t));
  return (
    <View style={st.track}>
      <Pressable onPress={press} accessibilityRole="button" accessibilityLabel={`${playing ? 'Pause' : 'Play'} ${t.title}`} style={({ pressed }) => [st.trackMain, pressed && { opacity: 0.6 }]}>
        <View style={[st.playBtn, mine && { backgroundColor: colors.panel }]}><PlayIcon playing={playing} /></View>
        <View style={{ flex: 1 }}>
          <Text style={st.trackTitle}>{t.title}</Text>
          <Text style={st.trackSub}>{[t.language, mins(t.duration_sec)].filter(Boolean).join(' · ')}{mine && p.loading ? ' · loading…' : ''}</Text>
        </View>
      </Pressable>
      {mine ? (
        <View style={{ paddingLeft: 46 }}>
          {t.description ? <Text style={st.desc}>{t.description}</Text> : null}
          {p.failed ? <Text style={st.desc}>This recording would not play here. Try again later, or open it on Wikimedia Commons.</Text> : null}
        </View>
      ) : null}
      <Text style={st.credit} onPress={t.commons_page ? () => Linking.openURL(t.commons_page!) : undefined}>{t.attribution}</Text>
    </View>
  );
}

/** A slim "now playing" bar shown above the tabs anywhere in the app. */
export function NowPlayingBar() {
  const p = usePlayer();
  if (!p.track) return null;
  return (
    <View style={st.bar}>
      <Pressable onPress={() => (p.playing ? pauseMusic() : resumeMusic())} accessibilityRole="button" accessibilityLabel={p.playing ? 'Pause music' : 'Play music'} style={st.barBtn}>
        <PlayIcon playing={p.playing} size={13} />
      </Pressable>
      <Text style={st.barTitle} numberOfLines={1}>{p.track.title}</Text>
      <Pressable onPress={stopMusic} accessibilityRole="button" accessibilityLabel="Stop music" style={st.barBtn}>
        <Text style={st.barStop}>✕</Text>
      </Pressable>
    </View>
  );
}

/* ------------------------------ Hymnal ------------------------------ */

const LANG: Record<string, string> = { en: 'English', de: 'Deutsch', nl: 'Nederlands' };
const THEME: Record<string, string> = {
  'eastern-church': 'From the Eastern Church', morning: 'Morning', evening: 'Evening', praise: 'Praise', thanksgiving: 'Thanksgiving',
  trust: 'Trust', comfort: 'Comfort', christmas: 'Advent and Christmas', lent: 'Lent and the Cross', easter: 'Easter',
};
const THEME_ORDER = ['eastern-church', 'praise', 'trust', 'comfort', 'thanksgiving', 'morning', 'evening', 'christmas', 'lent', 'easter'];

function HymnView({ hymn, close }: { hymn: Hymn; close: () => void }) {
  const [lang, setLang] = useState(hymn.versions[0].lang);
  const v = hymn.versions.find((x) => x.lang === lang) ?? hymn.versions[0];
  // The piano melody plays one verse and repeats, so you can keep singing.
  const melody: Track | undefined = hymn.melody
    ? { id: `melody-${hymn.id}`, title: `Melody · ${hymn.versions[0].title}`, language: 'Piano · repeats so you can sing every verse', group: 'melody', license: 'CC0', attribution: hymn.melody.credit, mp3: `./${hymn.melody.file}`, loop: true }
    : undefined;
  const tuneTrack = hymn.tune.name ? TRACK_BY_ID[`tune-${hymn.tune.name.toLowerCase().replace(/\s+/g, '-')}`] : undefined;
  return (
    <View>
      <BackButton text="Hymnal" onPress={close} />
      <View style={{ marginTop: 10 }} />
      <PageHead label="Hymn" title={v.title} sub={[v.author && `${v.author}${v.author_years ? ` (${v.author_years})` : ''}`, v.translator && `tr. ${v.translator}`, v.year].filter(Boolean).join(' · ')} />
      <Rule />
      {melody ? <View style={{ marginBottom: 6 }}><TrackRow t={melody} /></View> : null}
      {hymn.versions.length > 1 ? (
        <ChipRow>{hymn.versions.map((x) => <Chip key={x.lang} text={LANG[x.lang] ?? x.lang} on={x.lang === lang} onPress={() => setLang(x.lang)} />)}</ChipRow>
      ) : null}
      {v.stanzas.map((s, i) => (
        <View key={i} style={st.stanza}>
          <Text style={st.stanzaNo}>{i + 1}</Text>
          <View style={{ flex: 1 }}>
            {s.map((line, j) => <Text key={j} style={st.line}>{line}</Text>)}
            {v.refrain && i === 0 ? <View style={{ marginTop: 6 }}>{v.refrain.map((line, j) => <Text key={j} style={[st.line, st.refrain]}>{line}</Text>)}</View> : null}
          </View>
        </View>
      ))}
      {v.stanzas_omitted ? <Note>{v.stanzas_omitted}</Note> : null}
      {hymn.tune.name ? <Note>Tune: {hymn.tune.name}{hymn.tune.composer ? `, ${hymn.tune.composer}` : ''}{hymn.tune.year ? ` (${hymn.tune.year})` : ''}</Note> : null}
      {tuneTrack ? (
        <View style={{ marginTop: 10 }}>
          <Label>Sing along</Label>
          {tuneTrack ? <TrackRow t={tuneTrack} /> : null}
        </View>
      ) : null}
      {hymn.note ? <View style={{ marginTop: 14 }}><Body soft italic>{hymn.note}</Body></View> : null}
      <Note>Words in the public domain, in their original wording.</Note>
    </View>
  );
}

/* ------------------------------ Page ------------------------------ */

export function MusicPage({ top, exit }: { top: () => void; exit: () => void }) {
  const [tab, setTab] = useState<'listen' | 'hymnal'>('listen');
  const [hymn, setHymn] = useState<Hymn | null>(null);
  if (hymn) return <HymnView hymn={hymn} close={() => { setHymn(null); top(); }} />;
  const themes = [...THEME_ORDER, ...D.hymns.map((h) => h.theme ?? '').filter((t) => t && !THEME_ORDER.includes(t))];
  return (
    <View>
      <BackButton text="Pray" onPress={exit} />
      <View style={{ marginTop: 10 }} />
      <PageHead label="Lobgesang – Music & Hymns" title="Music for prayer" sub="Chant and sacred song to pray with, and a hymnal to sing from, in English, German and Dutch." />
      <Rule />
      <ChipRow>
        <Chip text="Listen" on={tab === 'listen'} onPress={() => setTab('listen')} />
        <Chip text="Hymnal" on={tab === 'hymnal'} onPress={() => setTab('hymnal')} />
      </ChipRow>
      {tab === 'listen' ? (
        <View>
          <Body soft italic>Music keeps playing while you move through the app, so you can pray the hours or the Jesus Prayer with it.</Body>
          {D.groups.map((g) => {
            const list = TRACKS.filter((t) => t.group === g.id);
            if (!list.length) return null;
            return (
              <View key={g.id} style={{ marginTop: 24 }}>
                <Label>{g.title}</Label>
                <Text style={st.groupSub}>{g.subtitle}</Text>
                {list.map((t) => <TrackRow key={t.id} t={t} />)}
              </View>
            );
          })}
          <Note>Recordings from Wikimedia Commons, played from there; each one’s licence and performers are credited under it. Some are a century old, so expect some crackle.</Note>
        </View>
      ) : (
        <View>
          {themes.map((th) => {
            const list = D.hymns.filter((h) => h.theme === th);
            if (!list.length) return null;
            return (
              <View key={th} style={{ marginTop: 22 }}>
                <Label>{THEME[th] ?? th}</Label>
                {list.map((h) => (
                  <Pressable key={h.id} onPress={() => { setHymn(h); top(); }} accessibilityRole="button" style={({ pressed }) => [st.hymnRow, pressed && { backgroundColor: colors.panel }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={st.trackTitle}>{h.versions[0].title}</Text>
                      <Text style={st.trackSub}>{[...h.versions.map((v) => LANG[v.lang] ?? v.lang), h.melody ? 'melody to sing along' : ''].filter(Boolean).join(' · ')}</Text>
                    </View>
                    <Text style={st.chev}>›</Text>
                  </Pressable>
                ))}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  track: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.rule },
  trackMain: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  playBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.ember, alignItems: 'center', justifyContent: 'center', marginRight: 12, paddingLeft: 1 },
  trackTitle: { fontFamily: fonts.body, fontSize: 18, color: colors.cream },
  trackSub: { fontFamily: fonts.italic, fontSize: 14, color: colors.creamSoft },
  desc: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.cream, marginTop: 6 },
  credit: { fontFamily: fonts.italic, fontSize: 12.5, lineHeight: 17, color: colors.creamSoft, marginTop: 6, paddingLeft: 46 },
  groupSub: { fontFamily: fonts.italic, fontSize: 15, color: colors.creamSoft, marginBottom: 4 },
  hymnRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.rule },
  chev: { fontSize: 22, color: colors.gold, marginLeft: 10 },
  stanza: { flexDirection: 'row', marginTop: 16 },
  stanzaNo: { fontFamily: fonts.caps, fontSize: 13, color: colors.ember, width: 26, paddingTop: 4 },
  line: { fontFamily: fonts.body, fontSize: 18, lineHeight: 27, color: colors.cream },
  refrain: { fontFamily: fonts.italic, color: colors.goldText },
  bar: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.panel, borderTopWidth: 1, borderTopColor: colors.rule, paddingHorizontal: 12, height: 44 },
  barBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  barTitle: { flex: 1, fontFamily: fonts.italic, fontSize: 15, color: colors.cream, marginHorizontal: 6 },
  barStop: { fontSize: 15, color: colors.creamSoft },
});
