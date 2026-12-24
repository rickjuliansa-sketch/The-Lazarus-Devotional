// The Daily Office (top of Today) and the Daily Walk.
//
// Today opens like standing before a small iconostasis: three arched niches
// (Prayer of the hour, Saint of the day, Holy readings), a short reflection,
// "Begin the daily walk", one thing for the two of you tonight, and one reading
// for the season. The walk then leads through six stations, one screen each,
// with a small path of gold arches instead of a progress bar. Nothing is scored.
import React, { useState } from 'react';
import { Image, ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { DayInfo, fmt, MONTHS, WEEKDAYS } from './calendar';
import { iconFor, previewOverride } from './season-look';
import { Hour } from './hours';
import { SaintStub } from './content';
import { ICONS, IconAbout } from './data/icons';
import { Look } from './season-look';
import { useLook } from './season-art';
import { colors, fonts } from './theme';

/* ------------------------------ Icons ------------------------------ */

const slug = (t: string) => t.toLowerCase().replace(/^(st|sts|saint)\s+/, '').replace(/\(.*?\)/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

/** The icon for a saint, by Library id first, then by a slug of the name. */
export function saintIcon(stub?: SaintStub): { src: ImageSourcePropType; about?: IconAbout } | null {
  if (!stub) return null;
  const id = stub.saint?.id ?? slug(stub.name);
  const hit = ICONS[id] ?? Object.entries(ICONS).find(([k]) => id.startsWith(k) || k.startsWith(id.split('-')[0] + '-'))?.[1];
  return hit ?? null;
}

/** A drawn stand-in icon (gold ground, halo, robe in the season's colours) while a real one is missing. */
export function DrawnIcon({ robe, mantle }: { robe: string; mantle: string }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 130" preserveAspectRatio="xMidYMax slice">
      <Rect x={0} y={0} width={100} height={130} fill="#D9AE52" />
      <Circle cx={50} cy={42} r={23} fill="#F3DC98" stroke="#A97A22" strokeWidth={1.5} />
      <Circle cx={50} cy={44} r={11} fill="#C98F5E" />
      <Path d="M50 32 C42 32 38 40 39 48 C42 42 58 42 61 48 C62 40 58 32 50 32 Z" fill="#4A2E1A" />
      <Path d="M20 130 C22 92 34 66 50 64 C66 66 78 92 80 130 Z" fill={robe} />
      <Path d="M30 130 C34 96 40 74 50 70 C56 82 58 104 56 130 Z" fill={mantle} />
      <Path d="M44 92 L56 92 M50 86 L50 100" stroke="#F3DC98" strokeWidth={2} />
    </Svg>
  );
}

/** A drawn Gospel book: red binding, gold cross and corner bosses. */
function GospelBook({ look }: { look: Look }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice">
      <Rect x={0} y={0} width={100} height={130} fill={look.deep} />
      <Rect x={20} y={30} width={60} height={78} rx={3} fill="#7A1A22" stroke="#E2C065" strokeWidth={2} />
      <Path d="M50 44 V94 M38 58 H62 M41 82 L59 78" stroke="#E2C065" strokeWidth={3} strokeLinecap="round" />
      {[[25, 35], [75, 35], [25, 103], [75, 103]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={3.2} fill="#E2C065" />)}
      <Circle cx={50} cy={69} r={6} fill="none" stroke="#E2C065" strokeWidth={1.5} />
    </Svg>
  );
}

/* --------------------------- Arch niche ---------------------------- */

function ArchNiche({ kicker, title, sub, onPress, children, label }: { kicker: string; title: string; sub?: string; onPress: () => void; children: React.ReactNode; label: string }) {
  const look = useLook();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [st.niche, pressed && { opacity: 0.75 }]}>
      <View style={[st.archOuter, { backgroundColor: look.frame, borderColor: look.gold }]}>
        <View style={[st.keystone, { backgroundColor: look.gold }]} />
        <View style={[st.archInner, { borderColor: look.gold }]}>{children}</View>
      </View>
      <Text style={[st.kicker, { color: look.gold }]} numberOfLines={2}>{kicker}</Text>
      <Text style={st.nicheTitle} numberOfLines={2}>{title}</Text>
      {sub ? <Text style={st.nicheSub} numberOfLines={2}>{sub}</Text> : null}
    </Pressable>
  );
}

/** The small celestial clock: gold rings, eight hour marks, the current one lit. */
export function CelestialClock({ size = 26, hourIndex = 0, color }: { size?: number; hourIndex?: number; color: string }) {
  const marks = Array.from({ length: 8 }, (_, i) => {
    const a = ((i * 45 - 90) * Math.PI) / 180;
    const lit = i === hourIndex;
    return <Line key={i} x1={50 + 36 * Math.cos(a)} y1={50 + 36 * Math.sin(a)} x2={50 + 46 * Math.cos(a)} y2={50 + 46 * Math.sin(a)} stroke={color} strokeWidth={lit ? 7 : 3} strokeLinecap="round" opacity={lit ? 1 : 0.65} />;
  });
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
      <Circle cx={50} cy={50} r={48} fill="#1B2C4A" stroke={color} strokeWidth={3} />
      <Circle cx={50} cy={50} r={32} fill="none" stroke={color} strokeWidth={1.5} opacity={0.8} />
      {marks}
      <Circle cx={39} cy={45} r={9} fill={color} />
      <Path d="M66 49 a10 10 0 1 1 -8 -12 a8 8 0 1 0 8 12z" fill={colors.cream} />
    </Svg>
  );
}

/* --------------------------- Daily office -------------------------- */

const HOUR_INDEX: Record<string, number> = { Midnight: 0, Matins: 1, 'First Hour': 2, 'Third Hour': 3, 'Sixth Hour': 4, 'Ninth Hour': 5, Vespers: 6, Compline: 7 };
export function hourIndex(h: Hour): number {
  const k = Object.keys(HOUR_INDEX).find((x) => h.name.includes(x));
  return k ? HOUR_INDEX[k] : 4;
}

export function DailyOffice({ day, hour, saints, gospel, reflection, onWalk, onTonight, tonight, seasonal }: {
  day: DayInfo; hour: Hour; saints: SaintStub[]; gospel: string | null; reflection: string;
  onWalk: (station: number) => void; onTonight: () => void; tonight: { title: string; sub: string };
  seasonal: { title: string; sub: string; onPress: () => void } | null;
}) {
  const look = useLook();
  const dayIcon = previewOverride() ? look.icon : iconFor(day, look);
  const saint = saints[0];
  const sIcon = saintIcon(saint);
  return (
    <View>
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <SeasonSeal look={look} />
          <Text style={[st.seasonLabel, { color: look.gold, marginBottom: 0 }]}>{((previewOverride() ? null : day.season) ?? look.title).toUpperCase()}</Text>
        </View>
        <Text style={st.date} accessibilityRole="header">{day.gregorian.d} {MONTHS[day.gregorian.m - 1]}</Text>
        <Text style={st.osDate}>{WEEKDAYS[day.weekday]} · {fmt(day.julian, false)}, Old Style</Text>
        <Ornament color={look.gold} />
      </View>

      <View style={st.niches}>
        <ArchNiche kicker="Prayer of the hour" title={hour.name} sub={hour.theme.split('.')[0]} onPress={() => onWalk(0)} label={`Prayer of the hour: ${hour.name}. Begin the walk here`}>
          {dayIcon ? <Image source={dayIcon.src} style={st.fill} resizeMode="cover" accessibilityLabel={dayIcon.name} /> : <DrawnIcon robe={look.deep} mantle={look.accent} />}
        </ArchNiche>
        <ArchNiche kicker="Saint of the day" title={saint ? saint.name.replace(/\s*\(.*\)$/, '') : 'All saints'} sub={saint?.saint?.title ?? undefined} onPress={() => onWalk(1)} label={`Saint of the day: ${saint?.name ?? 'all saints'}`}>
          {sIcon ? <Image source={sIcon.src} style={st.fill} resizeMode="cover" accessibilityLabel={sIcon.about?.title ?? `Icon of ${saint?.name}`} /> : <DrawnIcon robe={look.frame} mantle={look.accent} />}
        </ArchNiche>
        <ArchNiche kicker="Holy readings" title={gospel ?? 'Epistle and Gospel'} sub="Epistle and Gospel" onPress={() => onWalk(2)} label="Holy readings">
          <GospelBook look={look} />
        </ArchNiche>
      </View>

      <Text style={st.reflection}>{reflection}</Text>

      <Pressable onPress={() => onWalk(0)} accessibilityRole="button" style={({ pressed }) => [st.walkBtn, { backgroundColor: look.btn, borderColor: look.gold }, pressed && { opacity: 0.8 }]}>
        <Text style={[st.walkBtnText, { color: look.btnInk }]}>Begin the daily walk  →</Text>
      </Pressable>

      <Pressable onPress={onTonight} accessibilityRole="button" style={({ pressed }) => [st.card, { borderColor: look.hairline }, pressed && { opacity: 0.8 }]}>
        <View style={{ flex: 1 }}>
          <Text style={[st.cardKicker, { color: look.gold }]}>TONIGHT, TOGETHER</Text>
          <Text style={st.cardTitle}>{tonight.title}</Text>
          <Text style={st.cardSub}>{tonight.sub}</Text>
        </View>
        <TwoCandles />
      </Pressable>

      {seasonal ? (
        <Pressable onPress={seasonal.onPress} accessibilityRole="button" style={({ pressed }) => [st.seasonRow, { borderTopColor: look.hairline }, pressed && { opacity: 0.8 }]}>
          <View style={[st.seasonThumb, { borderColor: look.gold }]}>
            {look.painting ? <Image source={look.painting.src} style={st.fill} resizeMode="cover" accessibilityLabel="" /> : <DrawnIcon robe={look.deep} mantle={look.accent} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[st.cardKicker, { color: look.gold }]}>FOR THIS SEASON</Text>
            <Text style={st.cardTitle}>{seasonal.title}</Text>
            <Text style={st.cardSub} numberOfLines={2}>{seasonal.sub}</Text>
          </View>
          <Text style={{ color: look.gold, fontSize: 20 }}>›</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function TwoCandles({ size = 34 }: { size?: number }) {
  const one = (x: number) => (
    <React.Fragment key={x}>
      <Path d={`M${x + 6} 1 C${x + 9} 5 ${x + 9} 9 ${x + 6} 12 C${x + 3} 9 ${x + 3} 5 ${x + 6} 1 Z`} fill="#F7C35A" />
      <Rect x={x + 3} y={12} width={6} height={22} rx={1} fill={colors.cream} />
    </React.Fragment>
  );
  return <Svg width={size} height={size} viewBox="0 0 34 34" accessible={false}>{one(4)}{one(18)}</Svg>;
}

function Ornament({ color }: { color: string }) {
  return (
    <Svg width={120} height={22} viewBox="0 0 120 22" style={{ marginTop: 6 }} accessible={false}>
      <Line x1={4} y1={11} x2={48} y2={11} stroke={color} strokeWidth={1} opacity={0.7} />
      <Line x1={72} y1={11} x2={116} y2={11} stroke={color} strokeWidth={1} opacity={0.7} />
      <Path d="M60 3 L63 11 L60 19 L57 11 Z" fill={color} />
    </Svg>
  );
}

/* ---------------------------- Daily walk --------------------------- */

export type WalkStation = { key: string; title: string; mark: string; render: () => React.ReactNode; art?: React.ReactNode };

/** The path of six small gold arches: done ones filled, the current one lit. */
function WalkPath({ count, current, onJump }: { count: number; current: number; onJump: (i: number) => void }) {
  const look = useLook();
  return (
    <View style={st.path} accessibilityLabel={`Station ${current + 1} of ${count}`}>
      <View style={[st.pathLine, { borderColor: look.gold }]} />
      {Array.from({ length: count }, (_, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <Pressable key={i} onPress={() => onJump(i)} accessibilityRole="button" accessibilityLabel={`Go to station ${i + 1}`} style={st.pathHit} hitSlop={6}>
            <View style={[st.pathArch, { borderColor: look.gold, backgroundColor: done || now ? look.gold : colors.night, opacity: done || now ? 1 : 0.7, marginTop: i % 2 ? 8 : 0 }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

export function DailyWalk({ stations, start, onLeave }: { stations: WalkStation[]; start: number; onLeave: () => void }) {
  const look = useLook();
  const [i, setI] = useState(Math.max(0, Math.min(start, stations.length - 1)));
  const s = stations[i];
  const last = i === stations.length - 1;
  return (
    <View>
      <View style={st.walkTop}>
        <Pressable onPress={() => (i ? setI(i - 1) : onLeave())} accessibilityRole="button" hitSlop={10}><Text style={st.walkNav}>‹ {i ? 'Back' : 'Today'}</Text></Pressable>
        <Text style={[st.walkStep, { color: look.gold }]}>{i + 1} · {s.title.toUpperCase()}</Text>
        <Pressable onPress={onLeave} accessibilityRole="button" accessibilityLabel="Leave the walk; it keeps your place" hitSlop={10}><Text style={st.walkNav}>Leave</Text></Pressable>
      </View>
      <WalkPath count={stations.length} current={i} onJump={setI} />
      <View style={{ alignItems: 'center', marginTop: 10 }}>
        <Text style={[st.stationMark, { color: look.accent }]} accessibilityElementsHidden importantForAccessibility="no">{s.mark}</Text>
        <Text style={st.stationTitle} accessibilityRole="header">{s.title}</Text>
      </View>
      {s.art ? <View style={{ alignItems: 'center', marginVertical: 12 }}><View style={[st.walkArch, { backgroundColor: look.frame, borderColor: look.gold }]}><View style={[st.archInner, { borderColor: look.gold }]}>{s.art}</View></View></View> : null}
      <View style={{ marginTop: 8 }}>{s.render()}</View>
      <Pressable onPress={() => (last ? onLeave() : setI(i + 1))} accessibilityRole="button" style={({ pressed }) => [st.walkBtn, { backgroundColor: last ? 'transparent' : look.btn, borderColor: look.gold, marginTop: 24 }, pressed && { opacity: 0.8 }]}>
        <Text style={[st.walkBtnText, { color: last ? look.gold : look.btnInk }]}>{last ? 'Back to today' : `Continue: ${stations[i + 1].title}  →`}</Text>
      </Pressable>
    </View>
  );
}

/** One character per season, stamped like a small red seal: a quiet nod to Cantonese. */
export const SEAL: Record<string, { ch: string; jp: string; en: string }> = {
  advent: { ch: '待', jp: 'doi6', en: 'waiting' },
  nativity: { ch: '生', jp: 'sang1', en: 'born' },
  theophany: { ch: '顯', jp: 'hin2', en: 'revealed' },
  winter: { ch: '冬', jp: 'dung1', en: 'winter' },
  lent: { ch: '齋', jp: 'zaai1', en: 'fasting' },
  holyweek: { ch: '苦', jp: 'fu2', en: 'the Passion' },
  pascha: { ch: '活', jp: 'wut6', en: 'alive' },
  pentecost: { ch: '靈', jp: 'ling4', en: 'the Spirit' },
  spring: { ch: '春', jp: 'ceon1', en: 'spring' },
  summer: { ch: '夏', jp: 'haa6', en: 'summer' },
  transfiguration: { ch: '光', jp: 'gwong1', en: 'light' },
  autumn: { ch: '秋', jp: 'cau1', en: 'autumn' },
};

export function SeasonSeal({ look, size = 22 }: { look: Look; size?: number }) {
  const seal = SEAL[look.key];
  if (!seal) return null;
  return (
    <View accessibilityLabel={`${seal.ch}, ${seal.jp}: ${seal.en}`} style={{ width: size, height: size, borderRadius: 3, backgroundColor: '#A8262B', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-4deg' }] }}>
      <Text style={{ color: '#F7E7C8', fontSize: size * 0.62, lineHeight: size * 0.8 }}>{seal.ch}</Text>
    </View>
  );
}

/** Shown once when a new season begins, then dismissed. */
export function SeasonWelcome({ look, onClose }: { look: Look; onClose: () => void }) {
  const seal = SEAL[look.key];
  return (
    <View style={[st.welcome, { borderColor: look.gold }]}>
      <SeasonSeal look={look} size={40} />
      <Text style={[st.welcomeKicker, { color: look.gold }]}>A new season begins</Text>
      <Text style={st.welcomeTitle}>{look.title}</Text>
      <Text style={st.welcomeLine}>{look.line}</Text>
      {seal ? <Text style={st.welcomeSeal}>{seal.ch} · {seal.jp} · “{seal.en}”</Text> : null}
      <Pressable onPress={onClose} accessibilityRole="button" style={[st.welcomeBtn, { backgroundColor: look.btn }]}>
        <Text style={{ fontFamily: fonts.uiBold, fontSize: 14, color: look.btnInk }}>Enter the season</Text>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  welcome: { borderWidth: 1, borderRadius: 8, padding: 20, alignItems: 'center', marginBottom: 18, backgroundColor: 'rgba(0,0,0,0.3)' },
  welcomeKicker: { fontFamily: fonts.ui, fontSize: 11, letterSpacing: 1.6, marginTop: 12, textTransform: 'uppercase' },
  welcomeTitle: { fontFamily: fonts.display, fontSize: 28, color: colors.cream, marginTop: 4, textAlign: 'center' },
  welcomeLine: { fontFamily: fonts.italic, fontSize: 16, color: colors.creamSoft, textAlign: 'center', marginTop: 6 },
  welcomeSeal: { fontFamily: fonts.ui, fontSize: 12, color: colors.creamSoft, marginTop: 10 },
  welcomeBtn: { marginTop: 16, minHeight: 44, paddingHorizontal: 24, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  fill: { width: '100%', height: '100%' },
  seasonLabel: { fontFamily: fonts.ui, fontSize: 11, letterSpacing: 1.8, marginBottom: 4 },
  date: { fontFamily: fonts.display, fontSize: 34, color: colors.cream, textAlign: 'center' },
  osDate: { fontFamily: fonts.italic, fontSize: 15, color: colors.creamSoft, marginTop: 2 },
  niches: { flexDirection: 'row', gap: 10, marginTop: 16 },
  niche: { flex: 1, minWidth: 0, alignItems: 'center' },
  archOuter: { width: '100%', aspectRatio: 0.72, padding: 5, borderTopLeftRadius: 999, borderTopRightRadius: 999, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, borderWidth: 1.5 },
  archInner: { flex: 1, overflow: 'hidden', borderTopLeftRadius: 999, borderTopRightRadius: 999, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, borderWidth: 1.5, backgroundColor: '#2A1E14' },
  keystone: { position: 'absolute', top: -6, alignSelf: 'center', left: '50%', marginLeft: -5, width: 10, height: 10, transform: [{ rotate: '45deg' }], zIndex: 2 },
  kicker: { fontFamily: fonts.uiBold, fontSize: 9.5, letterSpacing: 1.3, textAlign: 'center', marginTop: 8 },
  nicheTitle: { fontFamily: fonts.display, fontSize: 17, lineHeight: 19, color: colors.cream, textAlign: 'center', marginTop: 2 },
  nicheSub: { fontFamily: fonts.italic, fontSize: 13, lineHeight: 15, color: colors.creamSoft, textAlign: 'center' },
  reflection: { fontFamily: fonts.italic, fontSize: 17, lineHeight: 24, color: colors.cream, textAlign: 'center', marginTop: 18 },
  walkBtn: { minHeight: 48, borderRadius: 4, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 16, paddingHorizontal: 12 },
  walkBtnText: { fontFamily: fonts.uiBold, fontSize: 15 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 6, padding: 13, marginTop: 10, backgroundColor: 'rgba(0,0,0,0.25)' },
  cardKicker: { fontFamily: fonts.uiBold, fontSize: 10, letterSpacing: 1.5 },
  cardTitle: { fontFamily: fonts.display, fontSize: 19, color: colors.cream, marginTop: 2 },
  cardSub: { fontFamily: fonts.italic, fontSize: 14, color: colors.creamSoft },
  seasonRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, paddingTop: 12, marginTop: 18 },
  seasonThumb: { width: 46, height: 60, overflow: 'hidden', borderWidth: 1.5, borderTopLeftRadius: 999, borderTopRightRadius: 999, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  walkTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  walkNav: { fontFamily: fonts.ui, fontSize: 14, color: colors.creamSoft, paddingVertical: 8 },
  walkStep: { fontFamily: fonts.uiBold, fontSize: 10.5, letterSpacing: 1.5 },
  path: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 8, height: 34, paddingHorizontal: 6 },
  pathLine: { position: 'absolute', left: 18, right: 18, top: 14, borderTopWidth: 1, borderStyle: 'dashed', opacity: 0.6 },
  pathHit: { width: 32, alignItems: 'center' },
  pathArch: { width: 16, height: 18, borderWidth: 1.4, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  stationMark: { fontSize: 22, marginBottom: 2 },
  stationTitle: { fontFamily: fonts.display, fontSize: 30, color: colors.cream, textAlign: 'center' },
  walkArch: { width: 150, height: 196, padding: 6, borderWidth: 1.5, borderTopLeftRadius: 999, borderTopRightRadius: 999, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 },
});
