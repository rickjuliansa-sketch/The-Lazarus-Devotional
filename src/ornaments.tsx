// Simple vector ornaments, drawn in code (no images, no copyrighted art).
import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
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

export type TabIconName = 'today' | 'pray' | 'library' | 'calendar';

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
