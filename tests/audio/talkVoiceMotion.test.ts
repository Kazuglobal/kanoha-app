import { afterEach, describe, expect, it, vi } from "vitest";
import { speakTalkEnglish, speakTalkJapanese, stopTalkSpeech } from "@/lib/audio/englishTalkSpeech";
import { getMouthOpening, getTalkVoiceStatus, waveEnvelope } from "@/lib/audio/talkVoiceMotion";

/** 冒頭と末尾は無音の、短い PCM16。ブラウザに渡す音声をファイルに残さない。 */
function testWave(hz?: number) {
  const bytes = new Uint8Array(44 + 16000);
  const data = new DataView(bytes.buffer);
  data.setUint32(0, 0x52494646);
  data.setUint32(4, bytes.length - 8, true);
  data.setUint32(8, 0x57415645);
  data.setUint32(12, 0x666d7420);
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, 1, true);
  data.setUint32(24, 8000, true);
  data.setUint32(28, 16000, true);
  data.setUint16(32, 2, true);
  data.setUint16(34, 16, true);
  data.setUint32(36, 0x64617461);
  data.setUint32(40, bytes.length - 44, true);
  for (let i = 2044; i < 8044; i += 2) {
    data.setInt16(i, hz ? 8000 * Math.sin(Math.PI * i * hz / 8000) : 5600, true);
  }
  return "data:audio/wav;base64," + btoa(String.fromCharCode(...bytes));
}

function installAudio() {
  const items: AudioDouble[] = [];
  class AudioDouble {
    currentTime = 0;
    onplaying?: () => void;
    onended?: () => void;
    play = vi.fn(async () => undefined);
    pause = vi.fn();
    constructor() { items.push(this); }
  }
  vi.stubGlobal("Audio", AudioDouble);
  vi.stubGlobal("fetch", vi.fn(async () => ({
    ok: true, json: async () => ({ success: true, audioDataUrl: testWave() }),
  })));
  return items;
}

function installSynthesis() {
  class Line {
    onstart?: () => void;
    onend?: () => void;
    onerror?: () => void;
    onboundary?: () => void;
    lang = "";
    constructor(public text: string) {}
  }
  const lines: Line[] = [];
  vi.stubGlobal("SpeechSynthesisUtterance", Line);
  const synth = {
    speaking: true, pending: false, getVoices: () => [],
    speak: (line: Line) => lines.push(line), cancel: vi.fn(),
  };
  vi.stubGlobal("speechSynthesis", synth);
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 429 })));
  return { lines, synth };
}

afterEach(() => {
  stopTalkSpeech();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("おともだちの口と声", () => {
  it("音が出ている区間だけ口が開き、未知の音声形式も再生を妨げない", () => {
    const wave = waveEnvelope(testWave())!;
    expect(wave(0.02)).toBe(0);
    expect(wave(0.23)).toBeGreaterThan(0.7);
    expect(wave(0.87)).toBe(0);
    expect(waveEnvelope("data:audio/wav;base64,!!!")).toBeUndefined();
    expect(waveEnvelope("data:audio/mp3;base64,AA==")).toBeUndefined();
  });

  it("同じ大きさでも音色で唇の丸みを変え、無音で戻す", () => {
    const low = waveEnvelope(testWave(360))!;
    const high = waveEnvelope(testWave(1100))!;
    expect(low(0.23)).toBeCloseTo(high(0.23), 1);
    expect(low(0.23, "round")).toBeGreaterThan(0.7);
    expect(high(0.23, "round")).toBeLessThan(0.1);
    expect(low(0.01, "round")).toBe(0);
    expect(low(0.96, "round")).toBe(0);
  });

  it("準備と実際の再生を区別し、終了と中断で口を閉じ、別の声のキャッシュを使わない", async () => {
    const audio = installAudio();
    const played = speakTalkEnglish("Hello, friend!", "happy", "riku");
    expect(getTalkVoiceStatus()).toBe("loading");
    await vi.waitFor(() => expect(audio).toHaveLength(1));
    expect(getMouthOpening()).toBe(0);
    audio[0].onplaying?.();
    expect(getTalkVoiceStatus()).toBe("playing");
    audio[0].currentTime = 0.28;
    expect(getMouthOpening()).toBeGreaterThan(0.7);
    audio[0].currentTime = 0.81;
    expect(getMouthOpening()).toBe(0);
    audio[0].onended?.();
    await played;
    expect(getTalkVoiceStatus()).toBe("idle");
    const other = speakTalkEnglish("Hello, friend!", "happy", "mia");
    await vi.waitFor(() => expect(audio).toHaveLength(2));
    expect(vi.mocked(fetch).mock.calls.map(([, init]) => JSON.parse(String(init?.body)).voiceName)).toEqual(["Puck", "Kore"]);
    audio[1].onplaying?.();
    stopTalkSpeech();
    await other;
    expect(audio[1].pause).toHaveBeenCalled();
    expect(getTalkVoiceStatus()).toBe("idle");
  });

  it("予算切れのときは端末の声。長いヒントの途中でマイクを戻さず、次のセリフで古い声を止める", async () => {
    vi.useFakeTimers();
    const { lines, synth } = installSynthesis();
    const first = speakTalkJapanese("えんぴつを かりるときは、こう いってみよう。", "mia");
    await vi.advanceTimersByTimeAsync(5);
    expect(lines[0].lang).toBe("ja-JP");
    expect(getTalkVoiceStatus()).toBe("loading");
    lines[0].onstart?.();
    await vi.advanceTimersByTimeAsync(3210);
    expect(getTalkVoiceStatus()).toBe("playing");
    const second = speakTalkEnglish("See you tomorrow!");
    await vi.advanceTimersByTimeAsync(10);
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    expect(lines[1].lang).toBe("en-US");
    lines[1].onstart?.();
    lines[0].onend?.();
    expect(getTalkVoiceStatus()).toBe("playing");
    lines[1].onend?.();
    await Promise.all([first, second]);
    expect(getTalkVoiceStatus()).toBe("idle");
    expect(getMouthOpening()).toBe(0);
  });

  it("最初の再生が制限されたときは、タッチの瞬間に端末の声を試せる", async () => {
    vi.useFakeTimers();
    const { lines } = installSynthesis();
    const first = speakTalkEnglish("Hello, Mia!");
    await vi.advanceTimersByTimeAsync(1);
    lines[0].onerror?.();
    await first;
    expect(getTalkVoiceStatus()).toBe("unavailable");
    const next = speakTalkEnglish("Hello, Mia!");
    expect(lines).toHaveLength(2);
    lines[1].onstart?.();
    lines[1].onend?.();
    await next;
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(getTalkVoiceStatus()).toBe("idle");
  });

  it("音声が準備中のままでも端末の声に切り替わり、遅れて二重再生しない", async () => {
    vi.useFakeTimers();
    const { lines } = installSynthesis();
    const audio = installAudio();
    vi.stubGlobal("AudioContext", undefined);
    vi.stubGlobal("webkitAudioContext", undefined);
    const play = speakTalkEnglish("Are you ready?");
    await vi.advanceTimersByTimeAsync(3200);
    expect(lines).toHaveLength(1);
    expect(audio[0].pause).toHaveBeenCalled();
    lines[0].onstart?.();
    expect(getTalkVoiceStatus()).toBe("playing");
    lines[0].onend?.();
    await play;
    audio[0].onplaying?.();
    expect(getTalkVoiceStatus()).toBe("idle");
  });

  it("あいさつを連打しても同じ声の通信は一度。切り替えたら古い音声を待たずに止まる", async () => {
    vi.useFakeTimers();
    const audio = installAudio();
    let ready!: () => void;
    const wait = new Promise<void>((resolve) => { ready = resolve; });
    vi.stubGlobal("fetch", vi.fn(async () => {
      await wait;
      return { ok: true, json: async () => ({ success: true, audioDataUrl: testWave() }) };
    }));
    const first = speakTalkEnglish("Hi! I'm Mia!", "happy", "mia");
    const second = speakTalkEnglish("Hi! I'm Mia!", "happy", "mia");
    stopTalkSpeech();
    await Promise.all([first, second]);
    expect(fetch).toHaveBeenCalledTimes(1);
    ready();
    await vi.advanceTimersByTimeAsync(10);
    expect(audio).toHaveLength(0);
    expect(getTalkVoiceStatus()).toBe("idle");
  });

  it("読み上げが利用できなければ口だけ動かさず、再生できないことを知らせる", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false })));
    vi.stubGlobal("speechSynthesis", undefined);
    await speakTalkEnglish("Try another voice.");
    expect(getTalkVoiceStatus()).toBe("unavailable");
    expect(getMouthOpening()).toBe(0);
  });
});
