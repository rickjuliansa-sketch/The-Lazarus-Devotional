// The Jesus Prayer with a prayer rope (chotki) and an optional quiet timer.
// No streaks, no scores: the count only helps attention.

import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line } from 'react-native-svg';
import { Chip, ChipRow, Label, Note, TextLink } from './components';
import { colors, fonts, glow } from './theme';

export const JESUS_PRAYER = 'Lord Jesus Christ, Son of God, have mercy on me, a sinner.';

const ROPES = [33, 50, 100];
const MINUTES = [0, 5, 10, 15, 20];

const W = 300;
const CX = 150;
const CY = 140;
const R = 118;

function Rope({ knots, count }: { knots: number; count: number }) {
  // Beads run clockwise round the loop, starting just right of the cross at the foot.
  const gap = 0.32; // radians left open at the foot, where the cross hangs
  const span = Math.PI * 2 - gap * 2;
  const step = span / (knots - 1);
  const r = Math.min(7, ((step * R) / 2) * 0.72);
  const beads = Array.from({ length: knots }, (_, i) => {
    const a = Math.PI / 2 - gap - i * step; // from the bottom, going up the right side
    return { x: CX + R * Math.cos(a), y: CY + R * Math.sin(a) };
  });
  const foot = CY + R + 2;
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${W} 330`}>
      <Circle cx={CX} cy={CY} r={R} stroke={colors.gold} strokeOpacity={0.25} strokeWidth={1} fill="none" />
      {beads.map((b, i) => {
        const done = i < count;
        const current = i === count - 1;
        return (
          <Circle
            key={i}
            cx={b.x}
            cy={b.y}
            r={current ? r * 1.35 : r}
            fill={done ? (current ? colors.goldBright : colors.gold) : colors.night}
            stroke={done ? colors.goldBright : colors.gold}
            strokeOpacity={done ? 1 : 0.55}
            strokeWidth={1}
          />
        );
      })}
      {/* The cross bead and a small cross with a short tassel. */}
      <G>
        <Line x1={CX} y1={foot - 4} x2={CX} y2={foot + 10} stroke={colors.gold} strokeWidth={1.2} />
        <Circle cx={CX} cy={foot + 14} r={5} fill={count >= knots ? colors.goldBright : colors.night} stroke={colors.gold} strokeWidth={1.2} />
        <Line x1={CX} y1={foot + 21} x2={CX} y2={foot + 61} stroke={colors.gold} strokeWidth={2} strokeLinecap="round" />
        <Line x1={CX - 5} y1={foot + 27} x2={CX + 5} y2={foot + 27} stroke={colors.gold} strokeWidth={2} strokeLinecap="round" />
        <Line x1={CX - 11} y1={foot + 34} x2={CX + 11} y2={foot + 34} stroke={colors.gold} strokeWidth={2} strokeLinecap="round" />
        <Line x1={CX - 7} y1={foot + 47} x2={CX + 7} y2={foot + 52} stroke={colors.gold} strokeWidth={2} strokeLinecap="round" />
      </G>
    </Svg>
  );
}

function mmss(ms: number): string {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

export function JesusPrayer() {
  const [knots, setKnots] = useState(33);
  const [count, setCount] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    if (!endAt) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= endAt) {
        setEndAt(null);
        setEnded(true);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [endAt]);

  const tap = () => {
    if (minutes && !endAt && !ended) {
      setEndAt(Date.now() + minutes * 60_000);
      setNow(Date.now());
    }
    if (count >= knots) {
      setRounds(rounds + 1);
      setCount(1);
    } else setCount(count + 1);
  };
  const reset = () => {
    setCount(0);
    setRounds(0);
    setEndAt(null);
    setEnded(false);
  };

  const complete = count >= knots;
  const status = complete
    ? 'The rope is complete. Tap to begin again.'
    : count === 0
      ? 'Tap the rope at each prayer.'
      : '';

  return (
    <View style={{ alignItems: 'center' }}>
      <Label center>The Jesus Prayer</Label>
      <Text style={st.prayer}>{JESUS_PRAYER}</Text>

      <Pressable
        onPress={tap}
        accessibilityRole="button"
        accessibilityLabel={`Count a prayer. ${count} of ${knots}`}
        style={({ pressed }) => [st.ropeTap, pressed && { opacity: 0.85 }]}
      >
        <Rope knots={knots} count={count} />
        <View style={st.centre} pointerEvents="none">
          {count ? (
            <>
              <Text style={st.count}>{count}</Text>
              <Text style={st.of}>of {knots}</Text>
            </>
          ) : (
            <Text style={st.begin}>Tap to{'\n'}begin</Text>
          )}
        </View>
      </Pressable>

      {status ? <Text style={st.status} accessibilityLiveRegion="polite">{status}</Text> : null}
      {rounds > 0 ? <Text style={st.rounds}>{rounds + (complete ? 1 : 0)} {rounds + (complete ? 1 : 0) === 1 ? 'rope' : 'ropes'} prayed</Text> : null}

      {endAt ? <Text style={st.timer}>{mmss(endAt - now)}</Text> : null}
      {ended ? (
        <View style={st.end}>
          <Text style={st.endText}>The time is complete. Rest a moment in stillness before you rise.</Text>
        </View>
      ) : null}

      <View style={st.settings}>
        <Label>Rope</Label>
        <ChipRow>
          {ROPES.map((k) => (
            <Chip key={k} text={`${k} knots`} on={knots === k} onPress={() => { setKnots(k); setCount(0); setRounds(0); }} />
          ))}
        </ChipRow>
        <View style={{ marginTop: 14 }}>
          <Label>Quiet timer, in minutes</Label>
        </View>
        <ChipRow>
          {MINUTES.map((m) => (
            <Chip key={m} text={m ? String(m) : 'Off'} on={minutes === m} onPress={() => { setMinutes(m); setEndAt(null); setEnded(false); }} />
          ))}
        </ChipRow>
        <Note>The timer begins with your first prayer and ends without a sound.</Note>
        {count > 0 || ended ? <TextLink text="Begin again" onPress={reset} /> : null}
      </View>
      <Note center>Pray slowly, with attention, breathing gently. If the mind wanders, return without fuss to the words.</Note>
    </View>
  );
}

const st = StyleSheet.create({
  prayer: { fontFamily: fonts.displayItalic, fontSize: 26, lineHeight: 34, color: colors.goldBright, textAlign: 'center', marginTop: 4, paddingHorizontal: 8, ...glow },
  ropeTap: { width: '100%', maxWidth: 340, aspectRatio: 300 / 330, marginTop: 18 },
  centre: { position: 'absolute', left: 0, right: 0, top: `${(140 / 330) * 100 - 9}%`, alignItems: 'center' },
  count: { fontFamily: fonts.display, fontSize: 54, lineHeight: 60, color: colors.goldBright, ...glow },
  begin: { fontFamily: fonts.italic, fontSize: 18, lineHeight: 24, color: colors.creamSoft, textAlign: 'center', marginTop: 8 },
  of: { fontFamily: fonts.italic, fontSize: 16, color: colors.creamSoft },
  status: { fontFamily: fonts.italic, fontSize: 17, color: colors.creamSoft, marginTop: 6, textAlign: 'center' },
  rounds: { fontFamily: fonts.caps, fontSize: 12, letterSpacing: 1.6, color: colors.goldText, marginTop: 8 },
  timer: { fontFamily: fonts.caps, fontSize: 18, letterSpacing: 2, color: colors.goldText, marginTop: 12 },
  end: { marginTop: 16, paddingVertical: 14, paddingHorizontal: 18, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.gold },
  endText: { fontFamily: fonts.displayItalic, fontSize: 21, lineHeight: 28, color: colors.goldBright, textAlign: 'center' },
  settings: { alignSelf: 'stretch', marginTop: 30 },
});
