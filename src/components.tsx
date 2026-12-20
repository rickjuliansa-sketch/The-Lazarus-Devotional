import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, serif } from './theme';
import { chapter } from './readings';

export function Card({ label, title, children, accent }: { label?: string; title?: string; children?: React.ReactNode; accent?: boolean }) {
  return (
    <View style={[s.card, accent && s.cardAccent]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      {title ? <Text style={s.title}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function Body({ children, muted, italic }: { children: React.ReactNode; muted?: boolean; italic?: boolean }) {
  return <Text style={[s.body, muted && { color: colors.muted }, italic && { fontStyle: 'italic' }]}>{children}</Text>;
}

export function Note({ children }: { children: React.ReactNode }) {
  return <Text style={s.note}>{children}</Text>;
}

export function LinkButton({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button">
      <Text style={s.link}>{text}</Text>
    </Pressable>
  );
}

/** Shows a Bible chapter from Brenton, collapsed to `preview` verses until opened. */
export function Passage({ book, ch, preview = 4, heading }: { book: string; ch: number; preview?: number; heading?: string }) {
  const [open, setOpen] = useState(false);
  const verses = chapter(book, ch);
  const shown = open ? verses : verses.slice(0, preview);
  return (
    <View style={{ marginTop: 10 }}>
      {heading ? <Text style={s.passageHead}>{heading}</Text> : null}
      <Text style={s.scripture}>
        {shown.map(([v, t]) => (
          <Text key={v}>
            <Text style={s.verseNo}>{v} </Text>
            {t}{' '}
          </Text>
        ))}
      </Text>
      {verses.length > preview ? <LinkButton text={open ? 'Show less' : `Read all ${verses.length} verses`} onPress={() => setOpen(!open)} /> : null}
    </View>
  );
}

export const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.line,
  },
  cardAccent: { borderColor: colors.gold, borderWidth: 1.5, backgroundColor: '#FFFAEE' },
  label: { fontSize: 12, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.gold, fontWeight: '700', marginBottom: 6 },
  title: { fontFamily: serif, fontSize: 22, color: colors.ink, marginBottom: 6 },
  body: { fontSize: 16, lineHeight: 24, color: colors.ink, marginTop: 4 },
  note: { fontSize: 13, lineHeight: 19, color: colors.muted, marginTop: 10, fontStyle: 'italic' },
  link: { color: colors.wine, fontSize: 15, fontWeight: '600', marginTop: 8 },
  passageHead: { fontFamily: serif, fontSize: 17, color: colors.wine, marginBottom: 4 },
  scripture: { fontFamily: serif, fontSize: 17, lineHeight: 27, color: colors.ink },
  verseNo: { fontSize: 11, color: colors.gold, fontWeight: '700' },
});
