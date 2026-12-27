"use client";

import type { TtsVoiceName } from "@/lib/ai/tts";
import type { FriendId } from "@/lib/englishTalk/sceneThemes";
import { preloadVoice, speakVoice, stopCoachVoice } from "./coachSpeech";
import { getTalkVoiceStatus, setTalkVoiceStatus, syllableOpening, waveEnvelope } from "./talkVoiceMotion";

export type TalkVoiceMood = "happy" | "celebrate" | "think";
type Language = "ja" | "en";

const VOICES: Record<FriendId, { name: TtsVoiceName; pitch: number }> = {
  fuwari: { name: "Aoede", pitch: 1.16 },
  hinata: { name: "Aoede", pitch: 1.08 },
  mia: { name: "Kore", pitch: 1.12 },
  riku: { name: "Puck", pitch: 1.02 },
};

let generation = 0;
let cancelBrowser: (() => void) | undefined;

function emitSpeaking(started: boolean) {
  window.dispatchEvent(new CustomEvent(started ? "kanoha-coach-speaking-start" : "kanoha-coach-speaking-end"));
}

/** ブラウザの読み上げ。終了イベントが届かない場合も、長い日本語ヒントを途中で切らない。 */
function speakWithBrowser(text: string, lang: Language, friend: FriendId, gen: number, slow: boolean): Promise<boolean> {
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") return Promise.resolve(false);
  return new Promise((resolve) => {
    const line = new SpeechSynthesisUtterance(text);
    line.lang = lang === "en" ? "en-US" : "ja-JP";
    line.rate = slow ? 0.66 : lang === "en" ? 0.86 : 0.94;
    line.pitch = VOICES[friend].pitch;
    const voices = synth.getVoices?.() ?? [];
    const voice = voices.find((v) => v.lang?.replace("_", "-").toLowerCase() === line.lang.toLowerCase())
      ?? voices.find((v) => v.lang?.toLowerCase().startsWith(lang));
    if (voice) line.voice = voice;

    let started = false;
    let settled = false;
    let lastWord = 0;
    const begin = () => {
      if (settled || started || gen !== generation) return;
      started = true;
      lastWord = performance.now();
      emitSpeaking(true);
      setTalkVoiceStatus("playing", (shape) => syllableOpening((performance.now() - lastWord) / (slow ? 1300 : 1000), shape));
    };
    const finish = (spoken: boolean) => {
      if (settled) return;
      settled = true;
      window.clearInterval(check);
      line.onstart = line.onend = line.onerror = line.onboundary = null;
      cancelBrowser = undefined;
      if (started) emitSpeaking(false);
      resolve(spoken);
    };
    const cancel = () => {
      finish(false);
      try { synth.cancel(); } catch { /* 未対応 */ }
    };
    cancelBrowser = cancel;
    const issued = performance.now();
    const deadline = Math.max(5500, text.length * (lang === "ja" ? 340 : slow ? 230 : 170) + 2500);
    const check = window.setInterval(() => {
      const now = performance.now();
      if (gen !== generation || now - issued > deadline) return cancel();
      if (!started && synth.speaking) begin();
      if (!started && now - issued > 2000) return cancel();
      if (started && !synth.speaking && !synth.pending && now - lastWord > 300) finish(true);
    }, 150);
    line.onstart = begin;
    line.onboundary = () => {
      begin();
      lastWord = performance.now();
    };
    line.onend = () => finish(true);
    line.onerror = () => finish(false);
    try { synth.speak(line); } catch { finish(false); }
  });
}

function cancelPlayback() {
  generation++;
  cancelBrowser?.();
  stopCoachVoice();
}

async function speakLine(text: string, lang: Language, mood: TalkVoiceMood, friend: FriendId, slow = false) {
  if (typeof window === "undefined" || !text.trim()) return;
  const retry = getTalkVoiceStatus() === "unavailable";
  cancelPlayback();
  const gen = generation;
  setTalkVoiceStatus("loading");
  let played = false;
  try {
    // タップの直後しか鳴らせない端末で、再試行のときは通信より先に声を出す。
    if (retry) {
      played = await speakWithBrowser(text, lang, friend, gen, slow).catch(() => false);
      if (played || gen !== generation) return;
    }
    played = await speakVoice(text, {
      mood, lang, voiceName: VOICES[friend].name, silentFallback: true, slow,
      // 通信が遅いときも、端末に声があれば子どもを待たせない。
      waitMs: window.speechSynthesis?.getVoices?.().some((v) => v.lang?.toLowerCase().startsWith(lang))
        ? 2200 : 9500,
      onAudible: (url, seconds) => {
        if (gen !== generation) return;
        const read = waveEnvelope(url) ?? syllableOpening;
        setTalkVoiceStatus("playing", (shape) => read(seconds(), shape));
      },
    }).catch(() => false);
    if (gen === generation && !played && !retry) played = await speakWithBrowser(text, lang, friend, gen, slow);
  } catch {
    // 読み上げに対応しないブラウザでも、画面の会話とマイクを続けられる。
  } finally {
    if (gen === generation) setTalkVoiceStatus(played ? "idle" : "unavailable");
  }
}

export function speakTalkEnglish(text: string, mood: TalkVoiceMood = "happy", friend: FriendId = "fuwari", slow = false) {
  return speakLine(text, "en", mood, friend, slow);
}

export function speakTalkJapanese(text: string, friend: FriendId = "fuwari") {
  return speakLine(text, "ja", "think", friend);
}

export function stopTalkSpeech(): void {
  if (typeof window === "undefined") return;
  cancelPlayback();
  setTalkVoiceStatus("idle");
}

/** 始める前には呼ばない。答え次第で変わるセリフは先読みしない。 */
export function preloadTalkSceneSpeech(prompts: readonly string[], friend: FriendId = "fuwari"): void {
  if (typeof window === "undefined" || process.env.NODE_ENV === "test") return;
  for (const prompt of prompts) {
    preloadVoice(prompt, { mood: "happy", lang: "en", voiceName: VOICES[friend].name });
  }
}
