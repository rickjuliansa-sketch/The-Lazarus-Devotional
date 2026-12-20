// The voice behind "Listen". On phones built as apps this is expo-speech. In a
// browser it talks to the browser's speech synthesis directly, because several
// Android browsers need extra care: a language and an installed voice must be
// chosen, the utterance must be kept in memory or its "done" event never comes,
// a paused engine must be woken first, and the first sentence must start inside
// the tap itself. Some in-app viewers (web views) have no voice at all; then
// `speechSupported()` is false and the app says so instead of failing quietly.

import { Platform } from 'react-native';
import * as Speech from 'expo-speech';

type Opts = { rate: number; onDone: () => void; onError: () => void };

const isWeb = Platform.OS === 'web';
const synth = (): SpeechSynthesis | null =>
  isWeb && typeof window !== 'undefined' && window.speechSynthesis && typeof window.speechSynthesis.speak === 'function' && typeof SpeechSynthesisUtterance !== 'undefined'
    ? window.speechSynthesis
    : null;

export function speechSupported(): boolean {
  return !isWeb || synth() !== null;
}

let voice: SpeechSynthesisVoice | null = null;
function pickVoice(s: SpeechSynthesis): SpeechSynthesisVoice | null {
  const voices = s.getVoices?.() ?? [];
  if (!voices.length) return null;
  const en = voices.filter((v) => /^en[-_]/i.test(v.lang) || v.lang.toLowerCase() === 'en');
  const pool = en.length ? en : voices;
  return (
    pool.find((v) => /en[-_]GB/i.test(v.lang) && v.localService) ??
    pool.find((v) => v.localService) ??
    pool.find((v) => v.default) ??
    pool[0]
  );
}
try {
  const s = synth();
  if (s) {
    voice = pickVoice(s);
    s.addEventListener?.('voiceschanged', () => {
      voice = pickVoice(s);
    });
  }
} catch {
  // Some web views expose a broken speech object; then Listen explains instead.
}

// Keep the current utterance referenced so it is not garbage-collected
// before it ends (a Chrome on Android bug that loses the "end" event).
let current: SpeechSynthesisUtterance | null = null;
let watchdog: ReturnType<typeof setInterval> | null = null;

export function speak(text: string, o: Opts) {
  if (!isWeb) {
    Speech.speak(text, { rate: o.rate, language: 'en', onDone: o.onDone, onError: o.onError });
    return;
  }
  const s = synth();
  if (!s) {
    o.onError();
    return;
  }
  if (!voice) voice = pickVoice(s);
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice?.lang ?? 'en-US';
  if (voice) u.voice = voice;
  u.rate = o.rate;
  let finished = false;
  const finish = (ok: boolean) => {
    if (finished) return;
    finished = true;
    if (current === u) current = null;
    ok ? o.onDone() : o.onError();
  };
  u.onend = () => finish(true);
  u.onerror = (e) => {
    // "interrupted"/"canceled" come from our own stop(); they are not failures.
    const err = (e as SpeechSynthesisErrorEvent).error;
    if (err === 'interrupted' || err === 'canceled') return;
    finish(false);
  };
  current = u;
  if (s.paused) s.resume();
  s.speak(u);
  // Some engines stop firing events; if nothing is speaking any more, move on.
  if (watchdog) clearInterval(watchdog);
  watchdog = setInterval(() => {
    if (current !== u) {
      if (watchdog) clearInterval(watchdog);
      return;
    }
    if (!s.speaking && !s.pending) {
      if (watchdog) clearInterval(watchdog);
      finish(true);
    }
  }, 1500);
}

export function stop() {
  if (!isWeb) {
    Speech.stop();
    return;
  }
  current = null;
  if (watchdog) clearInterval(watchdog);
  synth()?.cancel();
}
