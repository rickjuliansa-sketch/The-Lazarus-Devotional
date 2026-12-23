// Small building blocks for the couple pages: month grid, date picker, time
// field, colour dots, switch rows.

import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { colors, fonts } from '../theme';
import { colorHex, ColorKey, dayNo, EVENT_COLORS, isoOf, parseISO, readTime, showDay, showTime, weekdayOf } from './model';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function monthTitle(y: number, m: number): string {
  return `${MONTHS[m - 1]} ${y}`;
}

/** Move a {y, m} by n months. */
export function addMonths(ym: { y: number; m: number }, n: number) {
  const m0 = ym.m - 1 + n;
  return { y: ym.y + Math.floor(m0 / 12), m: (((m0 % 12) + 12) % 12) + 1 };
}

/** The days shown for a month, Monday first, with blanks before and after. */
export function monthCells(y: number, m: number): (string | null)[] {
  const first = isoOf(y, m, 1);
  const lead = (weekdayOf(first) + 6) % 7; // Monday first
  const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= dim; d++) cells.push(isoOf(y, m, d));
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function MonthNav({ y, m, onMove }: { y: number; m: number; onMove: (n: number) => void }) {
  return (
    <View style={st.nav}>
      <Pressable onPress={() => onMove(-1)} style={st.navBtn} accessibilityRole="button" accessibilityLabel="Previous month">
        <Text style={st.navArrow}>‹</Text>
      </Pressable>
      <Text style={st.navTitle} accessibilityRole="header">{monthTitle(y, m)}</Text>
      <Pressable onPress={() => onMove(1)} style={st.navBtn} accessibilityRole="button" accessibilityLabel="Next month">
        <Text style={st.navArrow}>›</Text>
      </Pressable>
    </View>
  );
}

/** A month of days. `dots` gives up to four colours to show under each day. */
export function MonthGrid({ y, m, selected, today, dots, onPick, compact }: {
  y: number; m: number; selected?: string | null; today: string;
  dots?: (day: string) => string[]; onPick: (day: string) => void; compact?: boolean;
}) {
  const cells = monthCells(y, m);
  return (
    <View style={st.grid}>
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((w, i) => (
        <Text key={i} style={st.gridHead}>{w}</Text>
      ))}
      {cells.map((c, i) => {
        if (!c) return <View key={i} style={[st.cell, compact && st.cellCompact]} />;
        const ds = dots?.(c) ?? [];
        const isSel = c === selected;
        const isToday = c === today;
        return (
          <Pressable
            key={i}
            onPress={() => onPick(c)}
            style={({ pressed }) => [st.cell, compact && st.cellCompact, isToday && st.cellToday, isSel && st.cellSel, pressed && { opacity: 0.6 }]}
            accessibilityRole="button"
            accessibilityState={{ selected: isSel }}
            accessibilityLabel={`${showDay(c)}${ds.length ? `, ${ds.length} ${ds.length === 1 ? 'thing' : 'things'}` : ''}`}
          >
            <Text style={[st.cellDay, isSel && { color: colors.goldBright }]}>{parseISO(c).d}</Text>
            {compact ? null : (
              <View style={st.dots}>
                {ds.slice(0, 4).map((col, j) => <View key={j} style={[st.dot, { backgroundColor: col }]} />)}
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** A day, with a small month grid that opens to change it. */
export function DateField({ label, value, onChange, today }: { label: string; value: string; onChange: (d: string) => void; today: string }) {
  const [open, setOpen] = useState(false);
  const [ym, setYm] = useState(() => ({ y: parseISO(value).y, m: parseISO(value).m }));
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={st.fieldLabel}>{label}</Text>
      <Pressable onPress={() => { setYm({ y: parseISO(value).y, m: parseISO(value).m }); setOpen(!open); }} style={st.valueRow} accessibilityRole="button" accessibilityLabel={`${label}: ${showDay(value, true)}. Change`}>
        <Text style={st.value}>{showDay(value, true)}</Text>
        <Text style={st.change}>{open ? 'Done' : 'Change'}</Text>
      </Pressable>
      {open ? (
        <View style={st.pickerBox}>
          <View style={st.yearRow}>
            <Pressable onPress={() => setYm({ ...ym, y: ym.y - 1 })} style={st.navBtn} accessibilityLabel="Previous year"><Text style={st.small}>« {ym.y - 1}</Text></Pressable>
            <Pressable onPress={() => setYm({ ...ym, y: ym.y + 1 })} style={st.navBtn} accessibilityLabel="Next year"><Text style={st.small}>{ym.y + 1} »</Text></Pressable>
          </View>
          <MonthNav y={ym.y} m={ym.m} onMove={(n) => setYm(addMonths(ym, n))} />
          <MonthGrid y={ym.y} m={ym.m} selected={value} today={today} compact onPick={(d) => { onChange(d); setOpen(false); }} />
        </View>
      ) : null}
    </View>
  );
}

/** A time typed freely: "7pm", "19:30", "7.30". On the web it is a native time box. */
export function TimeField({ label, value, onChange }: { label: string; value: string | undefined; onChange: (t: string | undefined) => void }) {
  const [text, setText] = useState(value ? showTime(value) : '');
  const parsed = readTime(text);
  if (Platform.OS === 'web') {
    return (
      <View style={{ flex: 1, marginBottom: 10 }}>
        <Text style={st.fieldLabel}>{label}</Text>
        {React.createElement('input', {
          type: 'time',
          value: value ?? '',
          'aria-label': label,
          onChange: (e: { target: { value: string } }) => onChange(e.target.value || undefined),
          style: { background: 'transparent', color: colors.cream, border: 'none', borderBottom: `1px solid ${colors.gold}`, fontFamily: fonts.body, fontSize: 18, padding: '10px 2px', minHeight: 48, colorScheme: 'dark', width: '100%' },
        })}
      </View>
    );
  }
  return (
    <View style={{ flex: 1, marginBottom: 10 }}>
      <Text style={st.fieldLabel}>{label}</Text>
      <TextInput
        value={text}
        onChangeText={(t) => { setText(t); onChange(readTime(t) ?? undefined); }}
        placeholder="e.g. 7pm"
        placeholderTextColor={colors.creamSoft}
        accessibilityLabel={label}
        style={st.timeInput}
      />
      {text && !parsed ? <Text style={st.hint}>Try “7pm” or “19:30”</Text> : null}
    </View>
  );
}

export function ColorDots({ value, onChange }: { value: ColorKey; onChange: (c: ColorKey) => void }) {
  return (
    <View style={st.colorRow}>
      {EVENT_COLORS.map((c) => (
        <Pressable
          key={c.key}
          onPress={() => onChange(c.key)}
          accessibilityRole="button"
          accessibilityLabel={c.name}
          accessibilityState={{ selected: value === c.key }}
          style={[st.colorBtn, value === c.key && { borderColor: colors.cream }]}
        >
          <View style={[st.colorFill, { backgroundColor: c.hex }]} />
        </Pressable>
      ))}
    </View>
  );
}

export function SwitchRow({ title, detail, value, onChange }: { title: string; detail?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={st.switchRow}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={st.switchTitle}>{title}</Text>
        {detail ? <Text style={st.switchDetail}>{detail}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.gold, false: colors.rule }} thumbColor={colors.cream} accessibilityLabel={title} />
    </View>
  );
}

/** A coloured bar for an event in a list. */
export function Swatch({ color, tall }: { color: ColorKey; tall?: boolean }) {
  return <View style={[st.swatch, tall && { alignSelf: 'stretch', height: undefined }, { backgroundColor: colorHex(color) }]} />;
}

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return <Text style={st.fieldLabel}>{children}</Text>;
}

export { dayNo };

const st = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  navArrow: { fontFamily: fonts.body, fontSize: 34, color: colors.ember, marginTop: -4 },
  navTitle: { fontFamily: fonts.display, fontSize: 26, color: colors.goldBright, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
  gridHead: { width: `${100 / 7}%`, textAlign: 'center', fontFamily: fonts.caps, fontSize: 11, color: colors.creamSoft, paddingVertical: 6, letterSpacing: 1 },
  cell: { width: `${100 / 7}%`, height: 52, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 6, borderRadius: 6 },
  cellCompact: { height: 42, justifyContent: 'center', paddingTop: 0 },
  cellToday: { backgroundColor: colors.goldLeaf },
  cellSel: { borderWidth: 1, borderColor: colors.goldText },
  cellDay: { fontFamily: fonts.body, fontSize: 17, color: colors.cream },
  dots: { flexDirection: 'row', gap: 3, marginTop: 4, height: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  fieldLabel: { fontFamily: fonts.caps, fontSize: 11, letterSpacing: 1.8, color: colors.ember, textTransform: 'uppercase', marginTop: 6 },
  valueRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderBottomWidth: 1, borderBottomColor: colors.gold },
  value: { flex: 1, fontFamily: fonts.body, fontSize: 18, color: colors.cream },
  change: { fontFamily: fonts.italic, fontSize: 16, color: colors.ember, paddingLeft: 10 },
  pickerBox: { borderWidth: 1, borderColor: colors.rule, padding: 8, marginTop: 8, backgroundColor: colors.panel },
  yearRow: { flexDirection: 'row', justifyContent: 'space-between' },
  small: { fontFamily: fonts.body, fontSize: 15, color: colors.creamSoft },
  timeInput: { fontFamily: fonts.body, fontSize: 18, color: colors.cream, borderBottomWidth: 1, borderBottomColor: colors.gold, minHeight: 48, paddingVertical: 10 },
  hint: { fontFamily: fonts.italic, fontSize: 14, color: colors.creamSoft },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 },
  colorBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  colorFill: { width: 28, height: 28, borderRadius: 14 },
  switchRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.rule },
  switchTitle: { fontFamily: fonts.body, fontSize: 18, color: colors.cream },
  switchDetail: { fontFamily: fonts.italic, fontSize: 14, color: colors.creamSoft, marginTop: 2 },
  swatch: { width: 4, height: 36, borderRadius: 2, marginRight: 12 },
});
