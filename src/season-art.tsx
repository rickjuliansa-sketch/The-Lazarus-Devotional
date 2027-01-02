// Seasonal pictures and atmosphere: the large picture on Today, a slimmer banner
// on the other tabs, the colour wash over each page, and gently falling snow,
// petals or leaves. Reads the look from SeasonContext (set in App.tsx).
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import { DayInfo } from './calendar';
import { iconFor, Look } from './season-look';
import { colors, fonts, glow } from './theme';
import { CandleGlow, SeasonMotif } from './ornaments';

export const SeasonContext = createContext<Look | null>(null);

export function useLook(): Look {
  const look = useContext(SeasonContext);
  if (!look) throw new Error('useLook needs a SeasonContext');
  return look;
}

/** True when the person has asked their phone for less motion. */
function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

let gradId = 0;
function useId(prefix: string) {
  return useMemo(() => `${prefix}-${++gradId}`, [prefix]);
}

/** A vertical gradient filling its parent: colour `from` at the top fading to `to`. */
function Fade({ stops }: { stops: { at: number; color: string; opacity: number }[] }) {
  const id = useId('fade');
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 10 100">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            {stops.map((s) => <Stop key={s.at} offset={s.at} stopColor={s.color} stopOpacity={s.opacity} />)}
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={10} height={100} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** The season's colour, washed over the top of the page and fading into the night. */
export function SeasonWash() {
  const look = useLook();
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.night }]} pointerEvents="none">
      <Fade stops={[
        { at: 0, color: look.wash, opacity: 1 },
        { at: 0.55, color: look.wash, opacity: 1 },
        { at: 1, color: look.wash, opacity: 0.3 },
      ]} />
    </View>
  );
}

/* ---------------------------- Particles ----------------------------- */

const COUNTS: Record<NonNullable<Look['particle']>, number> = { snow: 26, stars: 18, petals: 14, leaves: 10, fireflies: 14, motes: 10 };

function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function Flake({ kind, i, height, accent }: { kind: NonNullable<Look['particle']>; i: number; height: number; accent: string }) {
  const offset = rand(i + 1);
  const t = useRef(new Animated.Value(offset)).current;
  const rising = kind === 'fireflies' || kind === 'motes';
  const slow = kind === 'motes' || kind === 'fireflies' ? 2.2 : kind === 'snow' ? 1 : 1.4;
  const duration = (9000 + rand(i + 7) * 9000) * slow;
  useEffect(() => {
    // Start part-way through the fall, so the screen is not empty at first.
    const start = Animated.timing(t, { toValue: 1, duration: duration * (1 - offset), easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' });
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(t, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }),
    ]));
    start.start(({ finished }) => { if (finished) loop.start(); });
    return () => { start.stop(); loop.stop(); };
  }, [t, duration, offset]);

  const left = `${rand(i + 3) * 100}%` as const;
  const size = kind === 'snow' ? 2.5 + rand(i + 5) * 3.5 : kind === 'stars' ? 2 + rand(i + 5) * 2.5 : kind === 'leaves' ? 11 + rand(i + 5) * 7 : kind === 'petals' ? 7 + rand(i + 5) * 5 : 3 + rand(i + 5) * 2;
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: rising ? [height + 20, -20] : [-30, height + 30] });
  const sway = 10 + rand(i + 9) * 24;
  const translateX = t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, sway, 0, -sway, 0] });
  const rotate = t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(rand(i + 11) > 0.5 ? 1 : -1) * 540}deg`] });
  const opacity = kind === 'fireflies' || kind === 'stars'
    ? t.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, 0.9, 0.3, 0.95, 0.4, 0] })
    : t.interpolate({ inputRange: [0, 0.08, 0.9, 1], outputRange: [0, 1, 1, 0] });

  let body: React.ReactNode;
  if (kind === 'leaves') {
    const fill = ['#C8742E', '#B5482A', '#D9A441', '#8E3A1E'][i % 4];
    body = (
      <Svg width={size} height={size} viewBox="0 0 20 20">
        <Path d="M10 1 C15 5 17 11 10 19 C3 11 5 5 10 1 Z" fill={fill} opacity={0.85} />
        <Path d="M10 3 L10 18" stroke="#2A160A" strokeWidth={0.8} opacity={0.6} />
      </Svg>
    );
  } else if (kind === 'petals') {
    body = <View style={{ width: size, height: size * 0.62, borderRadius: size, backgroundColor: i % 3 ? '#F4DCD8' : '#F7EFE3', opacity: 0.8 }} />;
  } else if (kind === 'stars') {
    body = <View style={{ width: size, height: size, borderRadius: size, backgroundColor: '#FFE7A8', shadowColor: '#FFD27A', shadowOpacity: 1, shadowRadius: 6 }} />;
  } else if (kind === 'fireflies') {
    body = <View style={{ width: size, height: size, borderRadius: size, backgroundColor: '#FFE08A', shadowColor: '#FFD060', shadowOpacity: 1, shadowRadius: 8 }} />;
  } else if (kind === 'motes') {
    body = <View style={{ width: size, height: size, borderRadius: size, backgroundColor: accent, opacity: 0.45 }} />;
  } else {
    body = <View style={{ width: size, height: size, borderRadius: size, backgroundColor: '#F4F7FB', opacity: 0.55 + rand(i + 13) * 0.4 }} />;
  }
  const spins = kind === 'leaves' || kind === 'petals';
  return (
    <Animated.View style={{ position: 'absolute', top: 0, left, opacity, transform: [{ translateY }, { translateX }, ...(spins ? [{ rotate }] : [])] }}>
      {body}
    </Animated.View>
  );
}

/** Falling (or rising) particles for the season, behind or over the content. Touches pass through. */
export function SeasonParticles({ height, density = 1 }: { height: number; density?: number }) {
  const look = useLook();
  const reduce = useReduceMotion();
  if (!look.particle || reduce || height <= 0) return null;
  const n = Math.round(COUNTS[look.particle] * density);
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: n }, (_, i) => (
        <Flake key={`${look.key}-${i}`} kind={look.particle!} i={i} height={height} accent={look.accent} />
      ))}
    </View>
  );
}

/* ------------------------------ Pictures ---------------------------- */

/** The large seasonal picture at the top of Today, with the feast icon in a gold frame. */
export function SeasonHero({ day }: { day: DayInfo }) {
  const look = useLook();
  const icon = iconFor(day, look);
  const [h, setH] = useState(0);
  return (
    <View style={hs.wrap} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
      {look.painting ? (
        <Image source={look.painting.src} style={hs.painting} resizeMode="cover" accessibilityLabel={`${look.title}: ${look.painting.credit}`} />
      ) : (
        <DrawnScene look={look}>
          <SeasonMotif day={day} size={150} color={look.accent} opacity={0.5} />
        </DrawnScene>
      )}
      <Fade stops={[
        { at: 0, color: colors.chrome, opacity: 0.35 },
        { at: 0.35, color: look.wash, opacity: 0.05 },
        { at: 0.7, color: look.wash, opacity: 0.6 },
        { at: 1, color: look.wash, opacity: 1 },
      ]} />
      <SeasonParticles height={h} density={0.8} />
      <View style={hs.text}>
        {look.star ? <Star color={look.key === 'nativity' ? '#FFE3A0' : '#F3E6C4'} /> : null}
        {icon ? (
          <View style={[hs.iconFrame, { borderColor: colors.goldBright }]} accessible accessibilityRole="image" accessibilityLabel={`Icon: ${icon.name}. ${icon.credit}`}>
            <Image source={icon.src} style={hs.icon} resizeMode="cover" />
          </View>
        ) : null}
        <Text style={[hs.nature, { color: look.accent }]}>{look.nature.toUpperCase()}</Text>
        <Text style={hs.title} accessibilityRole="header">{look.title}</Text>
        <Text style={hs.line}>{look.line}</Text>
      </View>
      {look.painting ? <Text style={hs.credit} numberOfLines={1}>{look.painting.credit.replace(' Public domain.', '')}</Text> : null}
    </View>
  );
}

/** Stands in for a painting: the season's colours, candlelight and a large drawn motif. */
function DrawnScene({ look, children }: { look: Look; children?: React.ReactNode }) {
  return (
    <View style={[hs.painting, { backgroundColor: look.deep, alignItems: 'center', paddingTop: 34 }]} accessible={false}>
      <CandleGlow strength={2.2} cy="30%" />
      {children}
    </View>
  );
}

/** An eight-pointed star of Bethlehem with a soft glow. */
function Star({ color }: { color: string }) {
  const id = useId('star');
  const pts = Array.from({ length: 16 }, (_, k) => {
    const r = k % 2 ? 4 : k % 4 === 0 ? 20 : 11;
    const a = (k * Math.PI) / 8 - Math.PI / 2;
    return `${30 + r * Math.cos(a)},${30 + r * Math.sin(a)}`;
  }).join(' ');
  return (
    <View style={{ marginBottom: -6 }} accessible={false}>
      <Svg width={60} height={60} viewBox="0 0 60 60">
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.55} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={30} cy={30} r={30} fill={`url(#${id})`} />
        <Polygon points={pts} fill={color} />
      </Svg>
    </View>
  );
}

/** A slimmer seasonal picture at the top of the other tabs. */
export function SeasonBanner() {
  const look = useLook();
  const [h, setH] = useState(0);
  return (
    <View style={bs.wrap} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
      {look.painting ? (
        <Image source={look.painting.src} style={hs.painting} resizeMode="cover" accessibilityLabel={look.painting.credit} />
      ) : <DrawnScene look={look} />}
      <Fade stops={[
        { at: 0, color: colors.chrome, opacity: 0.3 },
        { at: 0.6, color: look.wash, opacity: 0.6 },
        { at: 1, color: look.wash, opacity: 1 },
      ]} />
      <SeasonParticles height={h} density={0.5} />
      <View style={bs.text}>
        <Text style={[hs.nature, { color: look.accent }]}>{look.nature.toUpperCase()}</Text>
        <Text style={bs.title}>{look.title}</Text>
      </View>
    </View>
  );
}

const hs = StyleSheet.create({
  wrap: { marginHorizontal: -22, marginTop: -24, height: 360, justifyContent: 'flex-end', overflow: 'hidden', backgroundColor: colors.chrome },
  painting: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  text: { alignItems: 'center', paddingHorizontal: 28, paddingBottom: 30 },
  iconFrame: { width: 92, height: 116, borderWidth: 2, borderTopLeftRadius: 46, borderTopRightRadius: 46, overflow: 'hidden', marginBottom: 14, backgroundColor: colors.chrome, padding: 3 },
  icon: { width: '100%', height: '100%', borderTopLeftRadius: 42, borderTopRightRadius: 42 },
  nature: { fontFamily: fonts.caps, fontSize: 11.5, letterSpacing: 2.2, marginBottom: 4, textShadowColor: 'rgba(0,0,0,0.9)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } },
  title: { fontFamily: fonts.display, fontSize: 38, lineHeight: 44, color: colors.goldBright, textAlign: 'center', ...glow, textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 12 },
  line: { fontFamily: fonts.italic, fontSize: 16.5, lineHeight: 23, color: colors.cream, textAlign: 'center', marginTop: 4, textShadowColor: 'rgba(0,0,0,0.9)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } },
  credit: { position: 'absolute', top: 8, right: 12, left: 12, textAlign: 'right', fontFamily: fonts.italic, fontSize: 10.5, color: 'rgba(232,220,196,0.75)', textShadowColor: 'rgba(0,0,0,0.9)', textShadowRadius: 4, textShadowOffset: { width: 0, height: 0 } },
});

const bs = StyleSheet.create({
  wrap: { marginHorizontal: -22, marginTop: -24, marginBottom: 18, height: 150, justifyContent: 'flex-end', overflow: 'hidden', backgroundColor: colors.chrome },
  text: { alignItems: 'center', paddingHorizontal: 24, paddingBottom: 16 },
  title: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, color: colors.goldBright, textAlign: 'center', ...glow, textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 12 },
});
