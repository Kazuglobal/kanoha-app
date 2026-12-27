"use client";

/**
 * かのはコーチ 音声再生マネージャー (Gemini TTS 専用エンジン)
 * - Google Gemini TTS による自然で愛らしい小学2年生女の子ボイス (Aoede) で再生
 * - Web Speech API (機械的な合成音声) は使用せず、高品質な Gemini 音声を一貫して使用
 * - キャッシュ機能により、定型セリフや褒め言葉はゼロ遅延で即時再生
 * - 発話中は「リップシンク（口パク）」イベントを発行し、キャラクターが生き生きとお喋り！
 */

import type { TtsVoiceName } from "@/lib/ai/tts";
import { getSharedAudioContext, installAudioUnlock } from "./audioUnlock";
import { createBoundedCache } from "./ttsCache";

installAudioUnlock();

/** 音声1件は数百KBあるので、直近の30件だけ覚える */
const MAX_CACHED_VOICES = 30;
const ttsAudioCache = createBoundedCache<string>(MAX_CACHED_VOICES);

type OnAudible = (url: string, seconds: () => number) => void;

type VoiceOptions = {
  mood?: "happy" | "celebrate" | "think";
  lang?: "ja" | "en";
  voiceName?: TtsVoiceName;
};

const loading = new Map<string, Promise<string | null>>();

let activeAudio: HTMLAudioElement | null = null;
let activeSource: AudioBufferSourceNode | null = null;
let isSpeakingState = false;
/** 再生リクエストの世代番号。新しい発話や停止で進み、古い発話は鳴らさない */
let playbackToken = 0;
/** 再生中の発話を待っている呼び出し元(止めたときも待ちを解く) */
let settlePending: (() => void) | null = null;

export function isCoachSpeaking(): boolean {
  return isSpeakingState;
}

export function stopCoachVoice(): void {
  playbackToken += 1;
  if (activeAudio) {
    activeAudio.onended = null;
    activeAudio.onplay = null;
    activeAudio.onplaying = null;
    activeAudio.onerror = null;
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (activeSource) {
    activeSource.onended = null;
    try {
      activeSource.stop();
    } catch {
      // already stopped
    }
    activeSource = null;
  }
  const settle = settlePending;
  settlePending = null;
  settle?.();
  setSpeaking(false);
}

function isCurrent(token: number): boolean {
  return token === playbackToken;
}

function setSpeaking(speaking: boolean) {
  const prev = isSpeakingState;
  isSpeakingState = speaking;
  if (typeof window !== "undefined" && (prev !== speaking || speaking)) {
    window.dispatchEvent(
      new CustomEvent(speaking ? "kanoha-coach-speaking-start" : "kanoha-coach-speaking-end")
    );
  }
}

/**
 * 定番の褒め言葉・称賛フレーズ（ランダムに選ばれ、子どものやる気を引き出します）
 */
export const PRAISE_PHRASES = [
  "やったね！大正解！すごいっ！",
  "大正解！そのちょうしだよ！",
  "やったぁ！よくできたね！すごいっ！",
  "すごいすごい！大正解！",
  "ばっちり正解！かっこいい！",
] as const;

/**
 * 優しい励ましフレーズ（間違えても安心させる声かけ）
 */
export const ENCOURAGE_PHRASES = [
  "おしい！もういっかい かんがえてみよう！",
  "だいじょうぶ！ゆっくり かんがえてみてね！",
  "あきらめないで、もういちど チャレンジしよう！",
] as const;

/**
 * Web Audio API を用いた音声データ再生（ブラウザの autoplay 制限を確実に突破するフォールバック）
 */
function playViaWebAudio(audioUrl: string, token: number, onAudible?: OnAudible, speed = 1): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const ctx = getSharedAudioContext();
      if (!ctx) return resolve(false);

      const base64Index = audioUrl.indexOf(";base64,");
      if (base64Index === -1) return resolve(false);
      const base64 = audioUrl.slice(base64Index + 8);
      const binaryString = window.atob(base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      ctx.decodeAudioData(
        bytes.buffer.slice(0),
        (audioBuffer) => {
          // デコード中に別の発話・停止があれば鳴らさない
          if (!isCurrent(token)) return resolve(true);
          // サスペンドしたままの端末は再生開始や終了の通知が来ない。
          if (onAudible && ctx.state !== "running") return resolve(false);
          try {
            const source = ctx.createBufferSource();
            source.buffer = audioBuffer;
            if (speed !== 1) source.playbackRate.value = speed;
            source.connect(ctx.destination);
            activeSource = source;

            setSpeaking(true);
            source.onended = () => {
              if (activeSource === source) activeSource = null;
              setSpeaking(false);
              resolve(true);
            };
            const start = ctx.currentTime;
            source.start(0);
            onAudible?.(audioUrl, () => (ctx.currentTime - start) * speed);
          } catch {
            setSpeaking(false);
            resolve(false);
          }
        },
        () => {
          if (isCurrent(token)) setSpeaking(false);
          resolve(false);
        }
      );
    } catch {
      setSpeaking(false);
      resolve(false);
    }
  });
}

/**
 * オーディオ要素を再生する共通ヘルパー
 * - play() の reject と onerror は両方発火しうるので、フォールバックは1回だけ実行する
 * - 鳴らせなかったときは false(呼び出し側がブラウザ読み上げに切り替えられる)。
 *   別の発話・停止で止めたときは、わざと止めたので true として扱う
 */
function playAudio(audioUrl: string, token: number, onAudible?: OnAudible, speed = 1): Promise<boolean> {
  return new Promise((done) => {
    if (!isCurrent(token)) return done(true);
    let startTimer: number | undefined;
    const resolve = (played = true) => {
      window.clearTimeout(startTimer);
      if (settlePending === resolve) settlePending = null;
      done(played);
    };
    settlePending = resolve;
    const audio = new Audio(audioUrl);
    audio.playbackRate = speed;
    audio.volume = 1.0;
    activeAudio = audio;
    let fellBack = false;

    const fallBack = async () => {
      if (fellBack) return;
      fellBack = true;
      window.clearTimeout(startTimer);
      audio.onended = null;
      audio.onplay = null;
      audio.onplaying = null;
      audio.onerror = null;
      audio.pause();
      if (activeAudio === audio) activeAudio = null;
      const ok = isCurrent(token) && (await playViaWebAudio(audioUrl, token, onAudible, speed));
      if (!ok && isCurrent(token)) setSpeaking(false);
      resolve(ok || !isCurrent(token));
    };

    audio.onplay = () => {
      if (isCurrent(token)) setSpeaking(true);
    };
    audio.onplaying = () => {
      window.clearTimeout(startTimer);
      if (isCurrent(token)) onAudible?.(audioUrl, () => audio.currentTime);
    };

    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      setSpeaking(false);
      resolve();
    };

    audio.onerror = () => {
      console.warn("[CoachVoice] Audio playback error, trying WebAudio fallback");
      void fallBack();
    };

    // 一部端末では play() が保留のままになる。会話中は、音が鳴る前だけ待ち時間を制限する。
    if (onAudible) {
      startTimer = window.setTimeout(() => {
        if (isCurrent(token) && activeAudio === audio) void fallBack();
      }, 2600);
    }
    let playPromise: Promise<void>;
    try {
      playPromise = audio.play();
    } catch {
      void fallBack();
      return;
    }
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        console.warn("[CoachVoice] Audio autoplay prevented, trying WebAudio fallback");
        void fallBack();
      });
    } else {
      resolve();
    }
  });
}

/**
 * かのはちゃんの応援ボイスを Gemini TTS で再生するメイン関数
 * ※ 機械音声（Web Speech API）は使用せず、Gemini TTS の高品質ボイスのみを使用します。
 */
export async function speakCoachVoice(
  text: string,
  mood: "happy" | "celebrate" | "think" = "happy"
): Promise<void> {
  await speakVoice(text, { mood });
}

/** 先読みと「はじめる」が重なっても、同じ声の同じセリフは1回だけ取りに行く。 */
function loadVoice(text: string, { mood = "happy", lang = "ja", voiceName = "Aoede" }: VoiceOptions) {
  const key = [voiceName, lang, mood, text].join(":");
  const cached = ttsAudioCache.get(key);
  if (cached) return Promise.resolve(cached);
  const pending = loading.get(key);
  if (pending) return pending;
  const request = requestVoice(text, { mood, lang, voiceName })
    .then((url) => {
      if (url) ttsAudioCache.set(key, url);
      return url;
    })
    .finally(() => loading.delete(key));
  loading.set(key, request);
  return request;
}

async function requestVoice(text: string, { mood, lang, voiceName }: Required<VoiceOptions>): Promise<string | null> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch("/api/ai/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lang === "ja" ? { text, mood, voiceName } : { text, mood, voiceName, lang }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.success && typeof data.audioDataUrl === "string" ? data.audioDataUrl : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

/** 再生に失敗したら false。手動停止や交代の場合は、古い発話を再試行しない。 */
export async function speakVoice(
  text: string,
  options: VoiceOptions & { silentFallback?: boolean; onAudible?: OnAudible; waitMs?: number; slow?: boolean } = {},
): Promise<boolean> {
  stopCoachVoice();
  const token = playbackToken;

  if (!text || typeof window === "undefined") return false;

  const { silentFallback, waitMs, onAudible } = options;
  const url = await new Promise<string | null>((resolve) => {
    // 「つぎへ」で旧発話を取り消す。遅れた取得結果はキャッシュに残すだけで再生しない。
    let timeout: number | undefined;
    const stopWaiting = () => finish(null);
    const finish = (result: string | null) => {
      if (timeout !== undefined) window.clearTimeout(timeout);
      if (settlePending === stopWaiting) settlePending = null;
      resolve(result);
    };
    settlePending = stopWaiting;
    if (waitMs !== undefined) timeout = window.setTimeout(stopWaiting, waitMs);
    void loadVoice(text, options).then(finish);
  });

  if (!isCurrent(token)) return true;
  if (url) return playAudio(url, token, onAudible, options.slow ? 0.77 : 1);

  // 呼び出し側（英会話ステージ等）が独自にブラウザ読み上げフォールバックを行う場合は、
  // 1200ms 後に kanoha-coach-speaking-end を誤発火させないようそのまま false を返す
  if (silentFallback || !isCurrent(token)) return false;

  // 音声通信が万一不通の場合でも、ロボット機械音声は鳴らさず、
  // リップシンク（口パクアニメーション）のみを短時間自然に行います
  setSpeaking(true);
  setTimeout(() => {
    if (isCurrent(token)) setSpeaking(false);
  }, 1200);
  return false;
}

/**
 * 正解時に「やったね！大正解！すごいっ！」などの温かい称賛ボイスを即時再生
 */
export async function playPraiseVoice(customPhrase?: string): Promise<string> {
  const phrase =
    customPhrase ?? PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("kanoha-coach-praise", {
        detail: { message: phrase, mood: "celebrate" },
      })
    );
  }
  await speakCoachVoice(phrase, "celebrate");
  return phrase;
}

/**
 * 不正解時に「おしい！もういっかい かんがえてみよう！」などの励ましボイスを再生
 */
export async function playEncourageVoice(customPhrase?: string): Promise<string> {
  const phrase =
    customPhrase ?? ENCOURAGE_PHRASES[Math.floor(Math.random() * ENCOURAGE_PHRASES.length)];
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("kanoha-coach-praise", {
        detail: { message: phrase, mood: "think" },
      })
    );
  }
  await speakCoachVoice(phrase, "think");
  return phrase;
}

/**
 * 学習開始時に主要な称賛・励ましボイスをバックグラウンドで事前ロード（正解時に0ms即時再生）
 */
export function preloadCoachVoices(phrases?: readonly string[]): void {
  if (typeof window === "undefined") return;
  if (!phrases && process.env.NODE_ENV === "test") return;
  const targetPhrases = phrases ?? [PRAISE_PHRASES[0], PRAISE_PHRASES[1], ENCOURAGE_PHRASES[0]];
  for (const text of targetPhrases) {
    const mood = text.includes("おしい") || text.includes("だいじょうぶ") ? "think" : "celebrate";
    void loadVoice(text, { mood });
  }
}

/** 任意のセリフ（日本語または英語）を、再生時と同じ声で先読みする。 */
export function preloadVoice(text: string, options: VoiceOptions = {}): void {
  if (typeof window === "undefined" || !text || process.env.NODE_ENV === "test") return;
  void loadVoice(text, options);
}
