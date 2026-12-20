import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { chapter } from './readings';
import { CandleGlow, Corners } from './ornaments';
import { colors, fonts, glow, type } from './theme';

/* ------------------------------ Text ------------------------------- */

/** Small capitals label (Cinzel), used to name each station of a page. */
export function Label({ children, color = colors.ember, center }: { children: React.ReactNode; color?: string; center?: boolean }) {
  return <Text style={[s.label, { color }, center && { textAlign: 'center' }]}>{children}</Text>;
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
  return (
    <View style={s.panelOuter}>
      <CandleGlow />
      <View style={s.panelInner}>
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
export function Passage({ book, ch, preview, heading, more = 'Read the whole chapter' }: { book: string; ch: number; preview?: number; heading?: string; more?: string }) {
  const verses = chapter(book, ch);
  const cut = preview !== undefined && verses.length > preview;
  return (
    <View style={{ marginTop: 12 }}>
      {heading ? <Text style={s.passageHead}>{heading}</Text> : null}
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

/* ------------------------------ Styles ----------------------------- */

export const s = StyleSheet.create({
  label: { fontFamily: fonts.caps, fontSize: type.caps, letterSpacing: 2.2, textTransform: 'uppercase', marginBottom: 8 },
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
});
