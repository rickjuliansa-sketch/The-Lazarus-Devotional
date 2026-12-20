// Simple vector ornaments, drawn in code (no images, no copyrighted art).
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { DayInfo, gregorianToJDN } from './calendar';
import { colors } from './theme';

/** Three-bar Orthodox cross; the footrest rises to the viewer's left. */
export function OrthodoxCross({ size = 20, color = colors.gold, weight = 2 }: { size?: number; color?: string; weight?: number }) {
  return (
    <Svg width={size * 0.75} height={size} viewBox="0 0 24 32">
      <Line x1={12} y1={1} x2={12} y2={31} stroke={color} strokeWidth={weight * 1.2} strokeLinecap="round" />
      <Line x1={8} y1={5.5} x2={16} y2={5.5} stroke={color} strokeWidth={weight * 1.2} strokeLinecap="round" />
      <Line x1={3} y1={11} x2={21} y2={11} stroke={color} strokeWidth={weight * 1.2} strokeLinecap="round" />
      <Line x1={6.5} y1={20} x2={17.5} y2={24} stroke={color} strokeWidth={weight * 1.2} strokeLinecap="round" />
    </Svg>
  );
}

/** Thin double gold rule with a small cross (or diamond) in the centre. */
export function Rule({ mark = 'cross', color = colors.gold, spacing = 28 }: { mark?: 'cross' | 'diamond'; color?: string; spacing?: number }) {
  const line = (
    <View style={{ flex: 1, height: 4, justifyContent: 'space-between' }}>
      <View style={{ height: 1, backgroundColor: color, opacity: 0.9 }} />
      <View style={{ height: 1, backgroundColor: color, opacity: 0.45 }} />
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: spacing }} accessible={false}>
      {line}
      <View style={{ paddingHorizontal: 12 }}>
        {mark === 'cross' ? (
          <OrthodoxCross size={22} color={color} weight={1.5} />
        ) : (
          <Svg width={10} height={10} viewBox="0 0 10 10">
            <Rect x={2} y={2} width={6} height={6} fill={color} transform="rotate(45 5 5)" />
          </Svg>
        )}
      </View>
      {line}
    </View>
  );
}

/** A gold halo arc, used above a saint's name. */
export function Halo({ color = colors.gold }: { color?: string }) {
  return (
    <Svg width={64} height={22} viewBox="0 0 64 22">
      <Path d="M4 21 A28 28 0 0 1 60 21" stroke={color} strokeWidth={1.6} fill="none" />
      <Path d="M11 21 A21 21 0 0 1 53 21" stroke={color} strokeWidth={0.8} fill="none" opacity={0.6} />
      <Circle cx={32} cy={5} r={1.6} fill={color} />
    </Svg>
  );
}

/** Small gold corner brackets, placed at the four corners of a framed panel. */
export function Corners({ color = colors.gold, inset = 6 }: { color?: string; inset?: number }) {
  const c = (pos: object, rotate: string) => (
    <View style={[{ position: 'absolute', width: 16, height: 16 }, pos]} pointerEvents="none">
      <Svg width={16} height={16} viewBox="0 0 16 16" style={{ transform: [{ rotate }] }}>
        <Path d="M1 15 V1 H15" stroke={color} strokeWidth={1.4} fill="none" />
        <Circle cx={5} cy={5} r={1.3} fill={color} />
      </Svg>
    </View>
  );
  return (
    <>
      {c({ top: inset, left: inset }, '0deg')}
      {c({ top: inset, right: inset }, '90deg')}
      {c({ bottom: inset, right: inset }, '180deg')}
      {c({ bottom: inset, left: inset }, '270deg')}
    </>
  );
}

/* ----------------------------- Tab icons ---------------------------- */

export type TabIconName = 'today' | 'pray' | 'together' | 'library' | 'calendar';

export function TabIcon({ name, color }: { name: TabIconName; color: string }) {
  const sw = 1.6;
  switch (name) {
    case 'today':
      return <OrthodoxCross size={24} color={color} weight={1.3} />;
    case 'pray': // a lit candle
      return (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path d="M12 2.5 C14.2 5.2 14.2 7.4 12 8.8 C9.8 7.4 9.8 5.2 12 2.5 Z" stroke={color} strokeWidth={sw} fill="none" strokeLinejoin="round" />
          <Rect x={9.5} y={10.5} width={5} height={10} stroke={color} strokeWidth={sw} fill="none" />
          <Line x1={6} y1={21.5} x2={18} y2={21.5} stroke={color} strokeWidth={sw} strokeLinecap="round" />
        </Svg>
      );
    case 'together': // two lit candles side by side
      return (
        <Svg width={28} height={24} viewBox="0 0 28 24">
          <Path d="M8.5 2.5 C10.4 4.8 10.4 6.7 8.5 7.9 C6.6 6.7 6.6 4.8 8.5 2.5 Z" stroke={color} strokeWidth={sw} fill="none" strokeLinejoin="round" />
          <Rect x={6.3} y={10} width={4.4} height={10.5} stroke={color} strokeWidth={sw} fill="none" />
          <Path d="M19.5 2.5 C21.4 4.8 21.4 6.7 19.5 7.9 C17.6 6.7 17.6 4.8 19.5 2.5 Z" stroke={color} strokeWidth={sw} fill="none" strokeLinejoin="round" />
          <Rect x={17.3} y={10} width={4.4} height={10.5} stroke={color} strokeWidth={sw} fill="none" />
          <Line x1={3} y1={21.5} x2={25} y2={21.5} stroke={color} strokeWidth={sw} strokeLinecap="round" />
        </Svg>
      );
    case 'library': // an open book
      return (
        <Svg width={26} height={24} viewBox="0 0 26 24">
          <Path d="M13 6 C10 4 6 4 2.5 5 V19 C6 18 10 18 13 20 C16 18 20 18 23.5 19 V5 C20 4 16 4 13 6 Z" stroke={color} strokeWidth={sw} fill="none" strokeLinejoin="round" />
          <Line x1={13} y1={6} x2={13} y2={20} stroke={color} strokeWidth={sw} />
        </Svg>
      );
    case 'calendar':
      return (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Rect x={3} y={5} width={18} height={16} rx={1.5} stroke={color} strokeWidth={sw} fill="none" />
          <Line x1={3} y1={10} x2={21} y2={10} stroke={color} strokeWidth={sw} />
          <Line x1={8} y1={2.5} x2={8} y2={7} stroke={color} strokeWidth={sw} strokeLinecap="round" />
          <Line x1={16} y1={2.5} x2={16} y2={7} stroke={color} strokeWidth={sw} strokeLinecap="round" />
          <Circle cx={12} cy={15.5} r={1.6} fill={color} />
        </Svg>
      );
  }
}

/* ---------------------------- Candle glow --------------------------- */

let glowId = 0;

/**
 * A soft warm radial glow, like candlelight on a dark wall. Fills its parent
 * (absolutely positioned, behind the content, no touches).
 */
export function CandleGlow({ strength = 1, cy = '42%' }: { strength?: number; cy?: string }) {
  const id = React.useMemo(() => `candle-glow-${++glowId}`, []);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={id} cx="50%" cy={cy} rx="62%" ry="58%" fx="50%" fy={cy} gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor="#F3C873" stopOpacity={0.13 * strength} />
            <Stop offset="0.45" stopColor={colors.wineGlow} stopOpacity={0.16 * strength} />
            <Stop offset="1" stopColor={colors.night} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={100} height={100} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/* --------------------------- Season motifs -------------------------- */
// Original simple line drawings, 64×64 viewBox, gold on the dark ground.

type P = { c: string };
const SW = 1.4;

/** A leaf (or bud, grain, catkin) as an absolute path: base (x, y), angle in degrees (0 = up, clockwise). */
function leaf(x: number, y: number, deg: number, len: number, w: number): string {
  const a = (deg * Math.PI) / 180;
  const pt = (lx: number, ly: number) => {
    const X = x + lx * Math.cos(a) - ly * Math.sin(a);
    const Y = y + lx * Math.sin(a) + ly * Math.cos(a);
    return `${X.toFixed(2)} ${Y.toFixed(2)}`;
  };
  return `M${pt(0, 0)} C${pt(w, -len * 0.3)} ${pt(w, -len * 0.75)} ${pt(0, -len)} C${pt(-w, -len * 0.75)} ${pt(-w, -len * 0.3)} ${pt(0, 0)} Z`;
}

/** Point at distance r from (x, y) in direction deg (0 = up, clockwise). */
function toward(x: number, y: number, deg: number, r: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [x + r * Math.sin(a), y - r * Math.cos(a)];
}

function Star({ x, y, r, c }: { x: number; y: number; r: number; c: string }) {
  return (
    <>
      {[0, 45, 90, 135].map((d) => {
        const len = d % 90 === 0 ? r : r * 0.55;
        const [x1, y1] = toward(x, y, d, len);
        const [x2, y2] = toward(x, y, d + 180, len);
        return <Line key={d} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={d % 90 === 0 ? 1.3 : 1} strokeLinecap="round" />;
      })}
      <Circle cx={x} cy={y} r={1.4} fill={c} />
    </>
  );
}

function Fir({ c, star }: P & { star?: boolean }) {
  const tiers = [24, 29, 34, 39, 44, 49, 54];
  return (
    <>
      {star ? <Star x={32} y={9} r={6} c={c} /> : null}
      <Line x1={32} y1={star ? 19 : 12} x2={32} y2={60} stroke={c} strokeWidth={SW} strokeLinecap="round" />
      {(star ? tiers : [17, ...tiers]).map((y, i, arr) => {
        const L = 5 + (i / (arr.length - 1)) * 12;
        return (
          <Path key={y} d={`M${32 - L} ${y + 6} Q${32 - L * 0.4} ${y + 1.5} 32 ${y} Q${32 + L * 0.4} ${y + 1.5} ${32 + L} ${y + 6}`} stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
        );
      })}
    </>
  );
}

function DoveWaters({ c }: P) {
  return (
    <>
      {/* rays of the Spirit */}
      {[26, 32, 38].map((x) => (
        <Line key={x} x1={32} y1={30} x2={x} y2={44} stroke={c} strokeWidth={0.9} strokeDasharray="1.5 2.5" strokeLinecap="round" opacity={0.8} />
      ))}
      {/* the dove, descending with wings raised */}
      <Path d="M32 33 C29 29 29 23 32 19 C35 23 35 29 32 33 Z" stroke={c} strokeWidth={SW} fill="none" strokeLinejoin="round" />
      <Path d="M31 22 C25 18 18 15 10 15 C15 19 21 23 30.5 25.5" stroke={c} strokeWidth={SW} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Path d="M33 22 C39 18 46 15 54 15 C49 19 43 23 33.5 25.5" stroke={c} strokeWidth={SW} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Path d="M30 19 L32 14 L34 19" stroke={c} strokeWidth={1.1} fill="none" strokeLinejoin="round" />
      {/* the waters of the Jordan */}
      <Path d="M8 49 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0 t8 0" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      <Path d="M12 55 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0" stroke={c} strokeWidth={1.1} fill="none" strokeLinecap="round" opacity={0.7} />
    </>
  );
}

function BuddingBranch({ c }: P) {
  return (
    <>
      <Path d="M10 58 C22 46 32 34 52 10" stroke={c} strokeWidth={SW + 0.2} fill="none" strokeLinecap="round" />
      <Path d="M24 44 C21 37 22 31 26 25" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      <Path d="M35 31 C41 29 47 30 53 33" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      <Path d="M43 21 C41 17 41 13 43 9" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      <Path d="M17 51 C13 49 10 46 9 42" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      {[
        [26, 25, 20], [53, 33, 100], [43, 9, 5], [52, 10, 40], [9, 42, -30], [30, 38, -45], [47, 18, 70],
      ].map(([x, y, d], i) => (
        <Path key={i} d={leaf(x, y, d, 5, 1.8)} fill={c} />
      ))}
    </>
  );
}

function PussyWillow({ c }: P) {
  // [x, y, angle] at the base of each catkin, close along the two stems
  const catkins: [number, number, number][] = [
    [22.6, 15, -35], [27.2, 22, 12], [26.4, 31, -30], [29.4, 38, 10], [29, 48, -28],
    [46.2, 19, 48], [42.8, 27, 6], [41.4, 35, 48], [37.4, 43, 2],
  ];
  return (
    <>
      <Path d="M30 62 C30 44 28 26 21 5" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      <Path d="M33 62 C35 46 40 30 50 10" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      {catkins.map(([x, y, d], i) => (
        <Path key={i} d={leaf(x, y, d, 6.5, 3.4)} fill={c} fillOpacity={0.6} stroke={c} strokeWidth={0.9} />
      ))}
      <Path d={leaf(21, 5.5, -18, 4, 1.6)} fill={c} />
      <Path d={leaf(50, 10, 28, 4, 1.6)} fill={c} />
    </>
  );
}

function Lamp({ c }: P) {
  return (
    <>
      {[-50, 0, 35].map((d) => {
        const [x1, y1] = toward(56.5, 27, d, 9.5);
        const [x2, y2] = toward(56.5, 27, d, d === 35 ? 12 : 13.5);
        return <Line key={d} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={1} strokeLinecap="round" opacity={0.75} />;
      })}
      <Path d="M56 37 C52.5 32 54 26 56.5 20 C59.5 26 60.5 32 56 37 Z" stroke={c} strokeWidth={SW} fill="none" strokeLinejoin="round" />
      <Path d="M56.3 34.5 C55 32 55.5 29.5 56.6 27.5 C57.8 29.5 58 32 56.3 34.5 Z" fill={c} />
      <Path d="M12 44 C12 37 30 35 44 37 C49 37.5 53 38.5 58 38.5 C57 43 52 47 44 48 L22 48 C16 48 12 47 12 44 Z" stroke={c} strokeWidth={SW} fill="none" strokeLinejoin="round" />
      <Path d="M12.5 42 C5 42 5 34 12 35.5" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      <Circle cx={30} cy={39.5} r={2} stroke={c} strokeWidth={1.1} fill="none" />
      <Path d="M24 48 L21 55 L43 55 L40 48" stroke={c} strokeWidth={SW} fill="none" strokeLinejoin="round" />
      <Line x1={16} y1={58} x2={48} y2={58} stroke={c} strokeWidth={SW} strokeLinecap="round" />
    </>
  );
}

function Blossom({ x, y, r, c }: { x: number; y: number; r: number; c: string }) {
  return (
    <>
      {[0, 72, 144, 216, 288].map((d) => {
        const [px, py] = toward(x, y, d, r);
        return <Circle key={d} cx={px} cy={py} r={r * 0.78} stroke={c} strokeWidth={1.1} fill={colors.night} />;
      })}
      <Circle cx={x} cy={y} r={r * 0.5} fill={c} />
    </>
  );
}

function PaschalBranch({ c }: P) {
  return (
    <>
      <Path d="M5 26 C18 14 38 10 59 16" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      <Path d="M24 15 C26 10 29 7 33 6" stroke={c} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      <Path d={leaf(14, 19, -135, 8, 2.6)} stroke={c} strokeWidth={1.1} fill="none" />
      <Path d={leaf(45, 12.5, 160, 8, 2.6)} stroke={c} strokeWidth={1.1} fill="none" />
      <Blossom x={8} y={24} r={2.6} c={c} />
      <Blossom x={33} y={6.5} r={2.4} c={c} />
      <Blossom x={56} y={15.5} r={2.8} c={c} />
      <Blossom x={38} y={14} r={2} c={c} />
      {/* the red egg: "Christ is risen" */}
      <Path d="M32 31 C40 31 44 42 44 48 C44 55 38.5 59 32 59 C25.5 59 20 55 20 48 C20 42 24 31 32 31 Z" fill={colors.wine} stroke={c} strokeWidth={SW} />
      <Line x1={32} y1={38} x2={32} y2={53} stroke={colors.goldBright} strokeWidth={1.2} strokeLinecap="round" />
      <Line x1={27} y1={43} x2={37} y2={43} stroke={colors.goldBright} strokeWidth={1.2} strokeLinecap="round" />
      <Line x1={29.5} y1={39.5} x2={34.5} y2={39.5} stroke={colors.goldBright} strokeWidth={1} strokeLinecap="round" />
      <Line x1={29} y1={47.5} x2={35} y2={49.5} stroke={colors.goldBright} strokeWidth={1} strokeLinecap="round" />
    </>
  );
}

function AscensionRays({ c }: P) {
  return (
    <>
      <Circle cx={32} cy={20} r={5} stroke={c} strokeWidth={SW} fill="none" />
      {[-75, -50, -25, 0, 25, 50, 75].map((d) => {
        const [x1, y1] = toward(32, 20, d, 9);
        const [x2, y2] = toward(32, 20, d, d % 50 === 0 ? 17 : 14);
        return <Line key={d} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={1.2} strokeLinecap="round" />;
      })}
      <Path d="M8 46 C7 40 13 37 18 40 C20 33 31 32 34 39 C38 35 46 37 46 43 C52 42 57 46 55 51 L10 51 C6 51 5 47 8 46 Z" stroke={c} strokeWidth={SW} fill={colors.night} strokeLinejoin="round" />
      <Path d="M16 58 L48 58" stroke={c} strokeWidth={1.1} strokeLinecap="round" opacity={0.6} />
      <Path d="M30 39 C32 36 35 35 37 36" stroke={c} strokeWidth={1} fill="none" opacity={0.7} />
    </>
  );
}

function Birch({ c }: P) {
  // leaves hang from short stalks along a drooping branch
  const hang: [number, number, number][] = [
    [16, 9.5, 205], [24, 12, 160], [31, 16.5, 200], [37, 22.5, 155], [42, 30, 200], [45, 38, 160],
  ];
  return (
    <>
      <Path d="M6 8 C22 8 38 16 46 44" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      {hang.map(([x, y, d], i) => {
        const [sx, sy] = toward(x, y, d, 3);
        return (
          <React.Fragment key={i}>
            <Line x1={x} y1={y} x2={sx} y2={sy} stroke={c} strokeWidth={1} />
            <Path d={leaf(sx, sy, d, 9, 3.8)} stroke={c} strokeWidth={1.1} fill={c} fillOpacity={0.2} strokeLinejoin="round" />
          </React.Fragment>
        );
      })}
      {/* catkins */}
      <Path d={leaf(10, 8.3, 185, 11, 1.5)} fill={c} />
      <Path d={leaf(46, 44, 172, 9, 1.4)} fill={c} />
      {/* fresh grass strewn on the church floor */}
      {[10, 15, 20, 25, 30].map((x, i) => (
        <Path key={x} d={`M${x} 60 Q${x + (i % 2 ? 3 : -2)} ${54 - i} ${x + (i % 2 ? 1 : 3)} ${48 - (i % 3) * 2}`} stroke={c} strokeWidth={1.1} fill="none" strokeLinecap="round" />
      ))}
    </>
  );
}

function Ear({ x, y, deg, c }: { x: number; y: number; deg: number; c: string }) {
  // grains in pairs up the ear, with fine awns
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 5; i++) {
    const [bx, by] = toward(x, y, deg, i * 4.2);
    out.push(<Path key={`l${i}`} d={leaf(bx, by, deg - 28, 5.5, 1.9)} fill={c} />);
    out.push(<Path key={`r${i}`} d={leaf(bx, by, deg + 28, 5.5, 1.9)} fill={c} />);
  }
  const [tx, ty] = toward(x, y, deg, 21);
  const [ax, ay] = toward(x, y, deg, 27);
  out.push(<Path key="t" d={leaf(tx - 0.1, ty, deg, 5, 1.8)} fill={c} />);
  out.push(<Line key="a" x1={tx} y1={ty} x2={ax} y2={ay} stroke={c} strokeWidth={0.8} />);
  return <>{out}</>;
}

function Wheat({ c }: P) {
  return (
    <>
      <Path d="M32 62 L32 30" stroke={c} strokeWidth={SW} strokeLinecap="round" />
      <Path d="M31 62 C28 50 22 40 17 33" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      <Path d="M33 62 C36 50 42 40 47 33" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      <Path d="M32 52 C26 47 20 46 14 47" stroke={c} strokeWidth={1.1} fill="none" strokeLinecap="round" />
      <Ear x={32} y={30} deg={0} c={c} />
      <Ear x={17} y={33} deg={-35} c={c} />
      <Ear x={47} y={33} deg={35} c={c} />
    </>
  );
}

function ApplesGrapes({ c }: P) {
  const grapes: [number, number][] = [[40, 28], [47, 28], [54, 28], [43.5, 34], [50.5, 34], [47, 40], [40.5, 40], [44, 46]];
  return (
    <>
      {/* apple */}
      <Path d="M22 34 C15 29 6 34 7 45 C8 55 15 60 22 57 C29 60 36 55 37 45 C38 34 29 29 22 34 Z" stroke={c} strokeWidth={SW} fill="none" strokeLinejoin="round" />
      <Path d="M22 34 C22 30 23 27 25.5 24" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      <Path d={leaf(25, 25, 60, 10, 3.4)} stroke={c} strokeWidth={1.1} fill={c} fillOpacity={0.2} />
      <Path d="M13 42 C14 39 16 37.5 18 37" stroke={c} strokeWidth={1} fill="none" strokeLinecap="round" opacity={0.7} />
      {/* grapes */}
      <Path d="M47 25 C47 20 49 16 53 13" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      <Path d="M48 18 C44 12 37 12 34 16 C38 16 42 19 48 18 Z" stroke={c} strokeWidth={1.1} fill={c} fillOpacity={0.2} strokeLinejoin="round" />
      <Path d="M53 13 C56 12 57 9 55 7" stroke={c} strokeWidth={1} fill="none" strokeLinecap="round" />
      {grapes.map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={3.3} stroke={c} strokeWidth={1.1} fill={colors.night} />
      ))}
    </>
  );
}

function Wildflowers({ c }: P) {
  return (
    <>
      {/* daisy */}
      <Path d="M24 62 C24 48 21 36 18 24" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
        <Path key={d} d={leaf(...toward(18, 18, d, 2.2), d, 6, 1.6)} stroke={c} strokeWidth={0.9} fill="none" />
      ))}
      <Circle cx={18} cy={18} r={2.2} fill={c} />
      {/* bellflower */}
      <Path d="M32 62 C33 48 36 38 42 30" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      <Path d="M42 30 C44 27 46 26 47 27" stroke={c} strokeWidth={1.1} fill="none" strokeLinecap="round" />
      <Path d="M47 27 C42.5 27 42 32 42.5 36 Q44 34.5 45 36.5 Q47 34.5 49 36.5 Q50 34.5 51.5 36 C52 32 51.5 27 47 27 Z" stroke={c} strokeWidth={1.1} fill={c} fillOpacity={0.25} strokeLinejoin="round" />
      {/* herb sprig */}
      <Path d="M40 62 C44 52 50 44 57 40" stroke={c} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      {[[44, 53, 20], [44, 53, 110], [49, 47, 30], [49, 47, 120], [54, 42, 45]].map(([x, y, d], i) => (
        <Path key={i} d={leaf(x, y, d, 6, 2)} fill={c} />
      ))}
      {/* grasses */}
      <Path d="M14 62 Q12 52 8 44" stroke={c} strokeWidth={1} fill="none" strokeLinecap="round" />
      <Path d="M18 62 Q19 54 14 46" stroke={c} strokeWidth={1} fill="none" strokeLinecap="round" />
      {[0, 1, 2, 3, 4].map((i) => (
        <Circle key={i} cx={27 + (i % 2) * 3} cy={40 - i * 3.5} r={1.2} fill={c} />
      ))}
      <Path d="M28.5 62 C28.5 52 28.5 46 28.5 40" stroke={c} strokeWidth={0.9} fill="none" />
    </>
  );
}

function FallingLeaves({ c }: P) {
  const one = (x: number, y: number, d: number, len: number) => (
    <React.Fragment key={`${x}-${y}`}>
      <Path d={leaf(x, y, d, len, len * 0.42)} stroke={c} strokeWidth={1.2} fill={c} fillOpacity={0.2} strokeLinejoin="round" />
      <Line x1={x} y1={y} x2={toward(x, y, d, len * 0.9)[0]} y2={toward(x, y, d, len * 0.9)[1]} stroke={c} strokeWidth={0.9} />
      <Line x1={x} y1={y} x2={toward(x, y, d + 180, 4)[0]} y2={toward(x, y, d + 180, 4)[1]} stroke={c} strokeWidth={1.1} strokeLinecap="round" />
    </React.Fragment>
  );
  return (
    <>
      {one(20, 6, 150, 12)}
      {one(44, 32, 55, 16)}
      {one(18, 46, -40, 14)}
      {one(46, 58, 100, 10)}
      <Path d="M24 22 C30 26 26 30 32 34" stroke={c} strokeWidth={0.9} fill="none" strokeDasharray="1.5 3" strokeLinecap="round" opacity={0.7} />
      <Path d="M40 40 C36 44 40 46 34 50" stroke={c} strokeWidth={0.9} fill="none" strokeDasharray="1.5 3" strokeLinecap="round" opacity={0.7} />
    </>
  );
}

function BasilCross({ c }: P) {
  const sprig = (side: 1 | -1) => {
    const x = (v: number) => 32 + side * v;
    const pts: [number, number, number][] = [[14, 52, 70], [18, 44, 55], [20, 35, 40], [19.5, 26, 20]];
    return (
      <React.Fragment key={side}>
        <Path d={`M${x(6)} 60 C${x(16)} 54 ${x(22)} 42 ${x(19)} 20`} stroke={c} strokeWidth={1.2} fill="none" strokeLinecap="round" />
        {pts.map(([px, py, d], i) => (
          <React.Fragment key={i}>
            <Path d={leaf(x(px), py, side * d, 6.5, 2.6)} fill={c} fillOpacity={0.85} />
            <Path d={leaf(x(px), py, side * (d - 95), 5.5, 2.3)} fill={c} fillOpacity={0.85} />
          </React.Fragment>
        ))}
        <Path d={leaf(x(19), 20, side * 5, 6, 2.2)} fill={c} />
      </React.Fragment>
    );
  };
  return (
    <>
      {sprig(-1)}
      {sprig(1)}
      <Line x1={32} y1={6} x2={32} y2={56} stroke={c} strokeWidth={1.8} strokeLinecap="round" />
      <Line x1={28.5} y1={12} x2={35.5} y2={12} stroke={c} strokeWidth={1.8} strokeLinecap="round" />
      <Line x1={24} y1={20} x2={40} y2={20} stroke={c} strokeWidth={1.8} strokeLinecap="round" />
      <Line x1={27.5} y1={42} x2={36.5} y2={45.5} stroke={c} strokeWidth={1.8} strokeLinecap="round" />
    </>
  );
}

function Olive({ c }: P) {
  const leaves: [number, number, number][] = [
    [18, 47, -60], [18, 47, 20], [26, 38, -40], [26, 38, 45], [35, 30, -25], [35, 30, 65], [44, 22, -5], [44, 22, 80], [51, 13, 30],
  ];
  return (
    <>
      <Path d="M8 58 C20 46 36 30 52 12" stroke={c} strokeWidth={SW} fill="none" strokeLinecap="round" />
      {leaves.map(([x, y, d], i) => (
        <Path key={i} d={leaf(x, y, d, 12, 2.4)} stroke={c} strokeWidth={1.1} fill={c} fillOpacity={0.15} strokeLinejoin="round" />
      ))}
      <Ellipse cx={30} cy={43} rx={2.8} ry={3.6} fill={c} />
      <Line x1={29} y1={35} x2={30} y2={39.5} stroke={c} strokeWidth={1} />
      <Ellipse cx={46} cy={30} rx={2.8} ry={3.6} fill={c} />
      <Line x1={42} y1={25} x2={45.2} y2={26.6} stroke={c} strokeWidth={1} />
    </>
  );
}

export type MotifKey =
  | 'fir-star' | 'fir' | 'dove' | 'budding' | 'willow' | 'lamp' | 'paschal' | 'ascension'
  | 'birch' | 'wheat' | 'fruit' | 'wildflowers' | 'leaves' | 'basil' | 'olive';

const MOTIFS: Record<MotifKey, { label: string; draw: (p: P) => React.ReactNode }> = {
  'fir-star': { label: 'Fir sprig beneath the star of Bethlehem', draw: (p) => <Fir {...p} star /> },
  fir: { label: 'Fir sprig', draw: (p) => <Fir {...p} /> },
  dove: { label: 'Dove descending over the waters of the Jordan', draw: (p) => <DoveWaters {...p} /> },
  budding: { label: 'Bare branch with first buds', draw: (p) => <BuddingBranch {...p} /> },
  willow: { label: 'Pussy-willow branch', draw: (p) => <PussyWillow {...p} /> },
  lamp: { label: 'Oil lamp: “Behold, the Bridegroom comes”', draw: (p) => <Lamp {...p} /> },
  paschal: { label: 'Blossoming branch and a red Paschal egg', draw: (p) => <PaschalBranch {...p} /> },
  ascension: { label: 'Rays of light rising above the clouds', draw: (p) => <AscensionRays {...p} /> },
  birch: { label: 'Birch branch and fresh grass, for Trinity Day', draw: (p) => <Birch {...p} /> },
  wheat: { label: 'Ears of wheat', draw: (p) => <Wheat {...p} /> },
  fruit: { label: 'Apples and grapes, blessed at the Transfiguration', draw: (p) => <ApplesGrapes {...p} /> },
  wildflowers: { label: 'Wildflowers and herbs, blessed at the Dormition', draw: (p) => <Wildflowers {...p} /> },
  leaves: { label: 'Falling autumn leaves', draw: (p) => <FallingLeaves {...p} /> },
  basil: { label: 'Sprigs of basil around the Cross', draw: (p) => <BasilCross {...p} /> },
  olive: { label: 'Olive sprig', draw: (p) => <Olive {...p} /> },
};

/** Which nature motif suits the day: by Church season first, then by feast, then by time of year (Old Calendar). */
export function motifFor(day: DayInfo): MotifKey {
  const { m, d } = day.julian;
  switch (day.season) {
    case 'Theophany Eve (fast)': return 'dove';
    case 'Nativity Fast':
    case 'Nativity season': return 'fir-star';
    case 'Great Lent': return 'budding';
    case 'Lazarus Saturday':
    case 'Palm Sunday': return 'willow';
    case 'Holy Week': return 'lamp';
    case 'Pascha':
    case 'Bright Week':
    case 'Paschal season': return 'paschal';
    case 'Ascension': return 'ascension';
    case 'Pentecost': return 'birch';
    case "Apostles' Fast": return 'wheat';
    case 'Dormition Fast': return m === 8 && d === 6 ? 'fruit' : 'wildflowers';
  }
  // Pentecost week, up to the Sunday of All Saints: the birch stays in church.
  const fromPascha = day.jdn - gregorianToJDN(day.pascha);
  if (fromPascha > 49 && fromPascha <= 56) return 'birch';
  if (m === 1 && d === 6) return 'dove'; // Theophany
  if (m === 8 && d === 15) return 'wildflowers'; // Dormition
  if (m === 9 && d === 14) return 'basil'; // Elevation of the Cross
  if (m >= 9 && m <= 11) return 'leaves';
  if (m === 12 || m === 1 || m === 2) return 'fir';
  if (m >= 6 && m <= 8) return 'wheat';
  return 'olive';
}

/** A small gold nature drawing for the season of the day. */
export function SeasonMotif({ day, motif, size = 56, color = colors.gold, opacity = 1 }: { day?: DayInfo; motif?: MotifKey; size?: number; color?: string; opacity?: number }) {
  const key = motif ?? (day ? motifFor(day) : 'olive');
  const m = MOTIFS[key];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={m.label} style={{ opacity }}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        {m.draw({ c: color })}
      </Svg>
    </View>
  );
}

export const MOTIF_KEYS = Object.keys(MOTIFS) as MotifKey[];
