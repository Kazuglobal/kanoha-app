import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RealtimeTalkMic } from "@/components/child/englishTalk/RealtimeTalkMic";

vi.mock("@/components/child/englishTalk/micSpeech", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/components/child/englishTalk/micSpeech")>(),
  // エンコード結果だけを模擬し、録音の終了判定と実際のSTTリクエストを通す。
  recordedAudio: vi.fn(async () => ({ audioBase64: "a".repeat(80), mimeType: "audio/webm" })),
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("RealtimeTalkMic: Web Audio フォールバック", () => {
  function setup() {
    let clock = 10_000;
    let sounding = false;
    let nextFrame: FrameRequestCallback | undefined;
    const stopTrack = vi.fn();
    vi.spyOn(Date, "now").mockImplementation(() => clock);
    vi.stubGlobal("SpeechRecognition", undefined);
    vi.stubGlobal("webkitSpeechRecognition", undefined);
    vi.stubGlobal("navigator", {
      ...window.navigator,
      mediaDevices: { getUserMedia: vi.fn(async () => ({ getTracks: () => [{ stop: stopTrack }] })) },
    });
    vi.stubGlobal("AudioContext", class {
      state = "running";
      createMediaStreamSource() { return { connect: vi.fn() }; }
      createAnalyser() {
        return { fftSize: 512, frequencyBinCount: 256, getByteTimeDomainData: (data: Uint8Array) => data.fill(sounding ? 160 : 128) };
      }
      close = vi.fn(async () => undefined);
    });
    vi.stubGlobal("MediaRecorder", class {
      state = "inactive";
      mimeType = "audio/webm";
      ondataavailable = null;
      onstop = null;
      start() { this.state = "recording"; }
      stop() { this.state = "inactive"; }
    });
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((fn) => { nextFrame = fn; return 1; });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => { nextFrame = undefined; });
    async function step(delta: number, voice: boolean) {
      clock += delta;
      sounding = voice;
      const frame = nextFrame;
      expect(frame).toBeTypeOf("function");
      nextFrame = undefined;
      await act(async () => { frame?.(clock); });
    }
    return { step, stopTrack };
  }

  it("5フレームの短い答えを450msの無音で送る。15秒も待たない", async () => {
    const { step, stopTrack } = setup();
    const onUtterance = vi.fn();
    const fetchStt = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true, transcript: "Dog" })),
    );
    render(<RealtimeTalkMic autoListen={false} onUtterance={onUtterance} />);
    await userEvent.click(screen.getByRole("button", { name: /こえで こたえる（タップでマイクON）/ }));
    await step(120, true);
    for (let i = 0; i < 4; i++) await step(20, true);
    expect(screen.getByTestId("live-transcript")).toBeInTheDocument();
    await step(450, false);
    await vi.waitFor(() => expect(onUtterance).toHaveBeenCalledWith("Dog"));
    expect(fetchStt).toHaveBeenCalledTimes(1);
    expect(stopTrack).toHaveBeenCalledTimes(1);
  });

  it("STT通信が失敗したら黙って録音しなおさず、すぐ再試行を案内する", async () => {
    const { step } = setup();
    const onUtterance = vi.fn();
    const fetchStt = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    render(<RealtimeTalkMic autoListen={false} onUtterance={onUtterance} />);
    await userEvent.click(screen.getByRole("button", { name: /こえで こたえる（タップでマイクON）/ }));
    await step(120, true);
    for (let i = 0; i < 4; i++) await step(20, true);
    await step(450, false);
    expect(await screen.findByRole("status")).toHaveTextContent("もういちど はなしてね");
    expect(onUtterance).not.toHaveBeenCalled();
    expect(fetchStt).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /こえで こたえる（タップでマイクON）/ })).toBeEnabled();
  });
});
