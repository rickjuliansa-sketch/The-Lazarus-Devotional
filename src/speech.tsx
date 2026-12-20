// Read aloud, with the phone's own voice (expo-speech; the browser's speech
// synthesis on the web). Only one reader speaks at a time. Text is spoken in
// short pieces so that long passages are not cut off by some browsers, and so
// that pause and resume work everywhere (Android has no native pause).

import React, { useEffect, useId, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Speech from './speech-engine';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors, fonts } from './theme';

const RATE = 0.9;

type Active = { id: string; chunks: string[]; i: number; paused: boolean };
let active: Active | null = null;
let generation = 0;
let unsupportedNotice = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

/** Split text into sentence-sized pieces of at most ~220 characters. */
function chunk(text: string): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n+/)) {
    const sentences = para.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g) ?? [para];
    let cur = '';
    for (const s of sentences) {
      if ((cur + s).length > 220 && cur) {
        out.push(cur.trim());
        cur = '';
      }
      cur += s;
    }
    if (cur.trim()) out.push(cur.trim());
  }
  // Very long sentences are split again at commas.
  return out.flatMap((c) => {
    if (c.length <= 260) return [c];
    const parts: string[] = [];
    let cur = '';
    for (const piece of c.split(/(?<=[,;:])\s+/)) {
      if ((cur + ' ' + piece).length > 220 && cur) {
        parts.push(cur.trim());
        cur = '';
      }
      cur += ' ' + piece;
    }
    if (cur.trim()) parts.push(cur.trim());
    return parts;
  }).filter(Boolean);
}

function speakCurrent() {
  const a = active;
  if (!a) return;
  const gen = ++generation;
  Speech.speak(a.chunks[a.i], {
    rate: RATE,
    onDone: () => {
      if (gen !== generation || active !== a || a.paused) return;
      a.i += 1;
      if (a.i >= a.chunks.length) {
        active = null;
        emit();
      } else speakCurrent();
    },
    onError: () => {
      if (gen !== generation) return;
      active = null;
      emit();
    },
  });
}

export function startReading(id: string, text: string) {
  stopReading();
  if (!Speech.speechSupported()) {
    unsupportedNotice = true;
    emit();
    return;
  }
  const chunks = chunk(text);
  if (!chunks.length) return;
  active = { id, chunks, i: 0, paused: false };
  emit();
  speakCurrent();
}

export function pauseReading() {
  if (!active || active.paused) return;
  active.paused = true;
  generation++;
  Speech.stop();
  emit();
}

export function resumeReading() {
  if (!active || !active.paused) return;
  active.paused = false;
  emit();
  speakCurrent();
}

/** Stop whatever is being read (called when the page changes). */
export function stopReading() {
  if (!active) return;
  active = null;
  generation++;
  Speech.stop();
  emit();
}

function useUnsupported(): boolean {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => unsupportedNotice,
  );
}

function useReaderState(id: string): 'idle' | 'playing' | 'paused' {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => (active?.id === id ? (active.paused ? 'paused' : 'playing') : 'idle'),
  );
}

/**
 * A quiet "Listen" control. `text` may be a function, so the text is only
 * built when it is needed.
 */
export function ReadAloud({ text, label = 'Listen', center }: { text: string | (() => string); label?: string; center?: boolean }) {
  const id = useId();
  const state = useReaderState(id);
  const unsupported = useUnsupported();
  // Stop when this control leaves the screen.
  useEffect(() => () => {
    if (active?.id === id) stopReading();
  }, [id]);

  const press = () => {
    if (state === 'playing') pauseReading();
    else if (state === 'paused') resumeReading();
    else startReading(id, typeof text === 'function' ? text() : text);
  };
  const word = state === 'playing' ? 'Pause' : state === 'paused' ? 'Resume' : label;

  return (
    <View style={center ? { alignSelf: 'center' } : undefined}>
    <View style={[st.row, center && { alignSelf: 'center' }]}>
      <Pressable
        onPress={press}
        accessibilityRole="button"
        accessibilityLabel={state === 'idle' ? `${label}: read aloud` : word}
        style={({ pressed }) => [st.btn, pressed && { opacity: 0.55 }]}
      >
        <View style={st.icon}>
          <Svg width={14} height={14} viewBox="0 0 14 14">
            {state === 'playing' ? (
              <>
                <Rect x={3} y={2} width={2.4} height={10} fill={colors.ember} />
                <Rect x={8.6} y={2} width={2.4} height={10} fill={colors.ember} />
              </>
            ) : (
              <Path d="M4 2 L12 7 L4 12 Z" fill={colors.ember} />
            )}
          </Svg>
        </View>
        <Text style={st.text}>{word}</Text>
      </Pressable>
      {state !== 'idle' ? (
        <Pressable onPress={stopReading} accessibilityRole="button" accessibilityLabel="Stop reading" style={({ pressed }) => [st.btn, { marginLeft: 14 }, pressed && { opacity: 0.55 }]}>
          <Text style={st.text}>Stop</Text>
        </Pressable>
      ) : null}
    </View>
    {unsupported ? (
      <Text style={st.note}>
        This screen has no voice to read with. Open the app in Chrome (Android) or Safari (iPhone), or add it to your home screen, and Listen will work.
      </Text>
    ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  btn: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingRight: 6 },
  icon: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.ember, alignItems: 'center', justifyContent: 'center', marginRight: 10, paddingLeft: 1 },
  note: { fontFamily: fonts.italic, fontSize: 15, lineHeight: 21, color: colors.creamSoft, marginTop: 4, maxWidth: 420 },
  text: { fontFamily: fonts.italic, fontSize: 17, color: colors.ember },
});
