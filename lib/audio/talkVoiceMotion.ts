/**
 * 音声の準備中はマイクだけを待たせる。口は実際に鳴り始めてから動かす。
 * フレームごとの音量は React の状態にせず、描画側から再生位置を読む。
 */
export type TalkVoiceStatus = "idle" | "loading" | "playing" | "unavailable";
const listeners = new Set<() => void>();
let status: TalkVoiceStatus = "idle";
type LipShape = "open" | "round";
let mouth: ((shape: LipShape) => number) | undefined;

export function subscribeTalkVoice(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const getTalkVoiceStatus = () => status;
export const getMouthOpening = () => mouth?.("open") ?? 0;
export const getLipRoundness = () => mouth?.("round") ?? 0;

export function setTalkVoiceStatus(next: TalkVoiceStatus, read?: (shape: LipShape) => number) {
  mouth = next === "playing" ? read : undefined;
  status = next;
  listeners.forEach((notify) => notify());
}

/**
 * TTS の PCM16 WAV を約 24ms ずつにまとめ、再生位置に対応する口の開きにする。
 * 再生中の音声のみ。マイク音声へのアクセスや、音声の永続化は行わない。
 */
export function waveEnvelope(url: string): ((seconds: number, shape?: LipShape) => number) | undefined {
  if (!url.startsWith("data:audio/wav;base64,")) return;
  try {
    const bytes = Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    if (view.byteLength < 44 || view.getUint32(0) !== 0x52494646 || view.getUint32(8) !== 0x57415645) return;
    let rate = 0;
    let stride = 0;
    for (let start = 12; start + 8 <= bytes.length;) {
      const tag = view.getUint32(start);
      const size = view.getUint32(start + 4, true);
      const first = start + 8;
      if (first + size > bytes.length) return;
      if (tag === 0x666d7420 && size >= 16) {
        if (view.getUint16(first, true) !== 1 || view.getUint16(first + 14, true) !== 16) return;
        rate = view.getUint32(first + 4, true);
        stride = view.getUint16(first + 12, true);
      }
      if (tag === 0x64617461 && (stride === 2 || stride === 4) && rate >= 8000 && rate <= 192000) {
        const step = Math.round(rate * 0.024) * stride;
        const levels = new Float32Array(Math.ceil(size / step));
        const rounded = new Float32Array(levels.length);
        for (let i = 0; i < levels.length; i++) {
          const end = Math.min(first + size, first + step * (i + 1));
          let energy = 0;
          let n = 0, changes = 0, previous = 0;
          for (let p = first + i * step; p + 1 < end; p += stride) {
            const sample = view.getInt16(p, true);
            energy += sample * sample;
            if (n) changes += (sample - previous) ** 2;
            previous = sample;
            n++;
          }
          const rms = Math.sqrt(energy / Math.max(1, n));
          levels[i] = Math.min(1, Math.sqrt(Math.max(0, rms - 180) / 7800));
          // 音色の簡単な目安。なめらかな母音で丸みを出し、息の音と無音では戻す。
          const brightness = Math.sqrt(changes / Math.max(1, energy)) * rate / (2 * Math.PI);
          const round = Math.min(1, (brightness - 150) / 140, (718 - brightness) / 315, (rms - 400) / 1460);
          rounded[i] = Math.max(0, round);
        }
        return (seconds, shape) => {
          const i = Math.floor(seconds * rate * stride / step);
          const data = shape === "round" ? rounded : levels;
          return ((data[i - 1] ?? 0) + (data[i] ?? 0) * 2 + (data[i + 1] ?? 0)) / 4;
        };
      }
      start = first + size + (size % 2);
    }
  } catch {
    // 音声の形式が違うときは再生自体を妨げない。
  }
}

/** 端末の読み上げでは波形が取れないので、語の始まりと発話のリズムを使う。 */
export function syllableOpening(seconds: number, shape?: LipShape): number {
  if (shape === "round") return 0;
  const rhythm = 0.47 + 0.36 * Math.sin(seconds * 28) + 0.17 * Math.sin(seconds * 15 + 0.4);
  return Math.max(0, Math.min(1, rhythm));
}
