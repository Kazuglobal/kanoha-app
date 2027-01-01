import { normalizeSpokenEnglish } from "@/lib/englishTalk/judge";

/** ブラウザの Web Speech API(SpeechRecognition)のうち、マイク部品が使う部分の型。 */

export interface SpeechRecognitionAlternative {
  transcript: string;
  confidence?: number;
}

export interface SpeechRecognitionResultItem extends ArrayLike<SpeechRecognitionAlternative> {
  isFinal?: boolean;
}

export interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results: ArrayLike<SpeechRecognitionResultItem>;
}

export type RealtimeSpeechRecognitionConstructor = new () => {
  lang: string;
  continuous?: boolean;
  interimResults?: boolean;
  maxAlternatives?: number;
  start: () => void;
  stop?: () => void;
  abort?: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

/**
 * まだ文の途中で後ろに単語が続く可能性が高いプレフィックス。
 * これだけの段階で isFinal になっても即座にマイクを切らず、少し待って続きの言葉を待つ。
 */
const INCOMPLETE_PREFIXES = new Set([
  "hello",
  "hi",
  "hey",
  "my",
  "my name",
  "my name is",
  "name",
  "name is",
  "i",
  "im",
  "i am",
  "im a",
  "i am a",
  "it",
  "its",
  "it is",
  "its a",
  "its an",
  "it is a",
  "it is an",
  "this",
  "this is",
  "this is a",
  "i like",
  "i want",
  "i need",
  "i feel",
  "i lost",
  "can i",
  "can i have",
  "can i borrow",
  "can you",
  "could you",
  "where is",
  "wheres the",
  "excuse me",
  "yes i",
  "no i",
]);

export function isIncompleteUtterance(rawText: string): boolean {
  const norm = normalizeSpokenEnglish(rawText);
  if (!norm) return true;
  return INCOMPLETE_PREFIXES.has(norm);
}

/** 録音をサーバーで文字にできないときの案内(ボタンで答えられる) */
export const SERVER_STT_UNAVAILABLE_HINT = "マイクが つかえないよ。ボタンで こたえてね";

/** マイクの使用がゆるされていないときの案内(おとなに頼む) */
export const MIC_PERMISSION_HINT = "マイクが つかえないよ。おうちの ひとに マイクを ゆるして もらってね。ボタンでも こたえられるよ";

/** 録音をサーバーで文字にしているあいだ、画面に出す言葉 */
export const LISTENING_TRANSCRIPT = "こえを ききとっています...";

/** 録音(VAD)の時間の上限: 誰も話さない待ち時間 / 1回の発話の長さ(ミリ秒) */
export const MAX_SILENT_WAIT_MS = 10_000;
export const MAX_UTTERANCE_MS = 15_000;

/** 録音を止めた後、最後のデータを受け取る。古い録音のイベントを永遠に待たない。 */
export async function recordedAudio(recorder: MediaRecorder, chunks: BlobPart[]): Promise<{ audioBase64: string; mimeType: string }> {
  const mimeType = recorder.mimeType || "audio/webm";
  if (recorder.state !== "inactive") {
    await new Promise<void>((resolve) => {
      const timer = window.setTimeout(resolve, 1000);
      recorder.onstop = () => { window.clearTimeout(timer); resolve(); };
      try { recorder.stop(); } catch { window.clearTimeout(timer); resolve(); }
    });
  }
  if (!chunks.length) return { audioBase64: "", mimeType };
  const buffer = await new Blob(chunks, { type: mimeType }).arrayBuffer().catch(() => null);
  if (!buffer) return { audioBase64: "", mimeType };
  let binary = "";
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte);
  return { audioBase64: window.btoa(binary), mimeType };
}

type SttRequest = {
  audioBase64: string;
  mimeType: string;
  lang: "en-US" | "ja-JP";
  sceneId?: string;
  turnId?: string;
  fruit?: string;
};

export async function requestRecordedTranscript(body: SttRequest, controller: AbortController) {
  // APIは最大2モデル×10秒。通信やレスポンス本文が途切れても再試行できるようにする。
  const timeout = window.setTimeout(() => controller.abort(), 22_000);
  try {
    const res = await fetch("/api/ai/stt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    return { status: res.status, transcript: res.ok && json?.success && typeof json.transcript === "string" ? json.transcript.trim() : "" };
  } catch {
    return { status: 0, transcript: "" };
  } finally {
    window.clearTimeout(timeout);
  }
}
