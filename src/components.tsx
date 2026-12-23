import React, { useContext, useState } from 'react';
import { SeasonContext } from './season-art';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { chapter } from './readings';
import { TRISAGION } from './hours';
import { ReadAloud } from './speech';
import { CandleGlow, Corners } from './ornaments';
import { colors, fonts, glow, type } from './theme';

/* ------------------------------ Text ------------------------------- */

/** Small capitals label (Cinzel), used to name each station of a page. */
export function Label({ children, color, center }: { children: React.ReactNode; color?: string; center?: boolean }) {
  const look = useContext(SeasonContext);
  return <Text style={[s.label, { color: color ?? look?.gold ?? colors.ember }, center && { textAlign: 'center' }]}>{children}</Text>;
}

export function Title({ children, center }: { children: React.ReactNode; center?: boolean }) {
  return <Text style={[s.title, center && { textAlign: 'center' }]} accessibilityRole="header">{children}</Text>;
}

export function Body({ children, soft, italic, center }: { children: React.ReactNode; soft?: boolean; italic?: boolean; center?: boolean }) {
  return <Text style={[s.body, soft && { color: colors.creamSoft }, italic && { fontFamily: fonts.italic }, center && { textAlign: 'center' }]}>{children}</Text>;
}

/** A short italic note, kept at the end of a station. */
export function Note({ children, center }: { children: React.ReactNode; center?: boolean }) {
  return <Text style={[s.note, center && { textAlign: 'center' }]}>{children}</Text>;
}

/* ----------------------------- Layout ------------------------------ */

/** An unboxed block of the page: label, optional title, then content. */
export function Station({ label, title, children, center }: { label: string; title?: string; children?: React.ReactNode; center?: boolean }) {
  return (
    <View>
      <Label center={center}>{label}</Label>
      {title ? <Title center={center}>{title}</Title> : null}
      {children}
    </View>
  );
}

/** The single framed panel of a screen: warm dark panel, candle glow, double gold border, corners. */
export function Panel({ children }: { children: React.ReactNode }) {
  const look = useContext(SeasonContext);
  const edge = look ? { borderColor: look.gold } : null;
  return (
    <View style={[s.panelOuter, edge, { borderRadius: 6 }]}>
      <CandleGlow />
      <View style={[s.panelInner, edge, { borderRadius: 4 }]}>
        <Corners />
        {children}
      </View>
    </View>
  );
}

/* --------------------------- Affordances --------------------------- */

/** A gentle text link with a 44pt tap area. */
export function TextLink({ text, onPress, center, label }: { text: string; onPress: () => void; center?: boolean; label?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [s.linkWrap, center && { alignSelf: 'center' }, pressed && { opacity: 0.55 }]}
    >
      <Text style={s.link}>{text}</Text>
    </Pressable>
  );
}

/** "Read …" affordance that reveals hidden content beneath it. */
export function Reveal({ closed, open, children, initiallyOpen = false }: { closed: string; open?: string; children: React.ReactNode; initiallyOpen?: boolean }) {
  const [isOpen, setOpen] = useState(initiallyOpen);
  return (
    <View>
      {isOpen ? children : null}
      <TextLink text={isOpen ? open ?? 'Close' : `${closed}  ›`} onPress={() => setOpen(!isOpen)} />
    </View>
  );
}

export function BackButton({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Back to ${text}`}
      hitSlop={6}
      style={({ pressed }) => [s.back, pressed && { opacity: 0.55 }]}
    >
      <Text style={s.backChev}>‹</Text>
      <Text style={s.backText}>{text}</Text>
    </Pressable>
  );
}

/* ---------------------------- Scripture ---------------------------- */

function Verses({ verses }: { verses: [number, string][] }) {
  return (
    <Text style={s.scripture}>
      {verses.map(([v, t]) => (
        <Text key={v}>
          <Text style={s.verseNo}>{v} </Text>
          {t}{' '}
        </Text>
      ))}
    </Text>
  );
}

/** A Bible chapter from Brenton. With `preview`, only the first verses show until opened. */
export function Passage({ book, ch, preview, heading, more = 'Read the whole chapter', listen }: { book: string; ch: number; preview?: number; heading?: string; more?: string; listen?: boolean }) {
  const verses = chapter(book, ch);
  const cut = preview !== undefined && verses.length > preview;
  return (
    <View style={{ marginTop: 12 }}>
      {heading ? <Text style={s.passageHead}>{heading}</Text> : null}
      {listen ? <ReadAloud text={() => `${heading ?? `${book} ${ch}`}. ${verses.map((v) => v[1]).join(' ')}`} /> : null}
      {cut ? (
        <PreviewedVerses verses={verses} preview={preview} more={more} />
      ) : (
        <Verses verses={verses} />
      )}
    </View>
  );
}

function PreviewedVerses({ verses, preview, more }: { verses: [number, string][]; preview: number; more: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Verses verses={open ? verses : verses.slice(0, preview)} />
      <TextLink text={open ? 'Show less' : `${more}  ›`} onPress={() => setOpen(!open)} />
    </View>
  );
}

/* ----------------------------- Prayers ----------------------------- */

/** The prayers of the Trisagion, with "(three times)" set as a red rubric. */
export function TrisagionPrayers({ omitLast, size = type.body, color = colors.cream }: { omitLast?: boolean; size?: number; color?: string }) {
  const list = omitLast ? TRISAGION.slice(0, -1) : TRISAGION;
  return (
    <View style={{ marginTop: 6 }}>
      {list.map((p, i) => {
        const m = p.match(/^(.*?)\s*(\(three times\))$/);
        return (
          <Text key={i} style={[s.prayer, { fontSize: size, lineHeight: Math.round(size * 1.55), color }]}>
            {m ? m[1] : p}
            {m ? <Text style={s.rubric}>{'  '}{m[2]}</Text> : null}
          </Text>
        );
      })}
    </View>
  );
}

/** Plain text of the Trisagion prayers, for reading aloud. */
export function trisagionText(omitLast?: boolean): string {
  return (omitLast ? TRISAGION.slice(0, -1) : TRISAGION).join('\n');
}

/* ------------------------------ Forms ------------------------------ */

/** A calm button: gold hairline frame, small capitals. `quiet` drops the frame. */
export function Button({ text, onPress, quiet, disabled, label }: { text: string; onPress: () => void; quiet?: boolean; disabled?: boolean; label?: string }) {
  const look = useContext(SeasonContext);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label ?? text}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [s.button, look && !quiet && { borderColor: look.gold }, quiet && s.buttonQuiet, pressed && { backgroundColor: colors.panel }, disabled && { opacity: 0.4 }]}
    >
      <Text style={[s.buttonText, look && { color: look.gold }, quiet && { color: look?.accent ?? colors.ember }]}>{text}</Text>
    </Pressable>
  );
}

/** A text field on a hairline. */
export function Field({ value, onChange, placeholder, multiline, label, autoFocus }: { value: string; onChange: (t: string) => void; placeholder?: string; multiline?: boolean; label: string; autoFocus?: boolean }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={colors.creamSoft}
      multiline={multiline}
      autoFocus={autoFocus}
      accessibilityLabel={label}
      style={[s.field, multiline && { minHeight: 110, textAlignVertical: 'top' }]}
    />
  );
}

/** A small round choice chip (selected: wine with gold text). */
export function Chip({ text, on, onPress }: { text: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.chip, on && s.chipOn]}>
      <Text style={[s.chipText, on && { color: colors.goldBright }]}>{text}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return <View style={s.chipRow}>{children}</View>;
}

/** Centered heading for a page: small label, glowing title, optional italic line. */
export function PageHead({ label, title, sub }: { label?: string; title: string; sub?: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      {label ? <Label center>{label}</Label> : null}
      <Text style={s.pageTitle} accessibilityRole="header">{title}</Text>
      {sub ? <Body center soft italic>{sub}</Body> : null}
    </View>
  );
}

/** A thin gold progress line. */
export function Progress({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={s.progress} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}>
      <View style={[s.progressFill, { width: `${pct * 100}%` }]} />
    </View>
  );
}

/** A tappable list row: title, optional line beneath, chevron. */
export function ListRow({ title, sub, onPress, right = '›', first }: { title: string; sub?: string; onPress: () => void; right?: string; first?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={sub ? `${title}. ${sub}` : title}
      style={({ pressed }) => [s.listRow, first && { borderTopWidth: 1 }, pressed && { backgroundColor: colors.panel }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={s.listTitle}>{title}</Text>
        {sub ? <Text style={s.listSub}>{sub}</Text> : null}
      </View>
      <Text style={s.listChev}>{right}</Text>
    </Pressable>
  );
}

/* ------------------------------ Styles ----------------------------- */

export const s = StyleSheet.create({
  label: { fontFamily: fonts.uiBold, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', marginBottom: 8 },
  title: { fontFamily: fonts.display, fontSize: type.title, lineHeight: 32, color: colors.goldBright, marginBottom: 6, ...glow },
  body: { fontFamily: fonts.body, fontSize: type.body, lineHeight: 26, color: colors.cream, marginTop: 4 },
  note: { fontFamily: fonts.italic, fontSize: type.note, lineHeight: 22, color: colors.creamSoft, marginTop: 12 },
  panelOuter: { borderWidth: 1, borderColor: colors.gold, padding: 3, backgroundColor: colors.panel, overflow: 'hidden' },
  panelInner: { borderWidth: 0.75, borderColor: colors.gold, paddingVertical: 28, paddingHorizontal: 22 },
  linkWrap: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  link: { fontFamily: fonts.italic, fontSize: 17, color: colors.ember },
  back: { flexDirection: 'row', alignItems: 'center', minHeight: 44, alignSelf: 'flex-start', paddingRight: 12 },
  backChev: { fontFamily: fonts.body, fontSize: 30, lineHeight: 34, color: colors.ember, marginRight: 6, marginTop: -3 },
  backText: { fontFamily: fonts.caps, fontSize: 13, letterSpacing: 2, color: colors.ember, textTransform: 'uppercase' },
  passageHead: { fontFamily: fonts.display, fontSize: 21, color: colors.goldText, marginBottom: 4 },
  scripture: { fontFamily: fonts.body, fontSize: type.scripture, lineHeight: 29, color: colors.cream },
  verseNo: { fontFamily: fonts.caps, fontSize: 11, color: colors.goldText },
  prayer: { fontFamily: fonts.body, fontSize: type.body, lineHeight: 26, color: colors.cream, marginBottom: 12 },
  rubric: { fontFamily: fonts.italic, color: colors.ember, fontSize: 15 },
  button: { minHeight: 48, paddingHorizontal: 18, borderWidth: 1, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  buttonQuiet: { borderColor: 'transparent', paddingHorizontal: 8 },
  buttonText: { fontFamily: fonts.uiBold, fontSize: 14, color: colors.goldBright },
  field: { fontFamily: fonts.body, fontSize: 18, lineHeight: 26, color: colors.cream, borderBottomWidth: 1, borderBottomColor: colors.gold, paddingVertical: 10, paddingHorizontal: 2, minHeight: 48, marginBottom: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  chip: { minHeight: 44, minWidth: 56, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.gold, borderRadius: 22 },
  chipOn: { backgroundColor: colors.wine, borderColor: colors.goldText },
  chipText: { fontFamily: fonts.body, fontSize: 16, color: colors.cream },
  pageTitle: { fontFamily: fonts.display, fontSize: 32, lineHeight: 40, color: colors.goldBright, textAlign: 'center', marginBottom: 6, ...glow },
  progress: { height: 4, backgroundColor: colors.rule, marginVertical: 10 },
  progressFill: { height: 4, backgroundColor: colors.gold },
  listRow: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.rule },
  listTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 27, color: colors.cream },
  listSub: { fontFamily: fonts.italic, fontSize: 15, lineHeight: 20, color: colors.creamSoft, marginTop: 2 },
  listChev: { fontFamily: fonts.body, fontSize: 26, color: colors.gold, paddingLeft: 10 },
});
