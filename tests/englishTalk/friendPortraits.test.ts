import { afterEach, describe, expect, it, vi } from "vitest";
import { createPortraits, type PortraitRequest } from "@/components/child/englishTalk/friend/portraits";
import { friendPose } from "@/components/child/englishTalk/friend/motion";
import { friendGrowth } from "@/lib/englishTalk/friendship";

afterEach(() => { vi.unstubAllGlobals(); });

function setup() {
  const worker = {
    postMessage: vi.fn<(message: PortraitRequest) => void>(),
    terminate: vi.fn(),
    onmessage: vi.fn<(message: { data: unknown }) => void>(),
  };
  vi.stubGlobal("Worker", class {
    constructor() { return worker; }
  });
  vi.stubGlobal("OffscreenCanvas", class {});
  const canvas = document.createElement("canvas");
  const ctx = { canvas, clearRect: vi.fn(), drawImage: vi.fn() } as unknown as CanvasRenderingContext2D;
  const portraits = createPortraits()!;
  const frame = friendPose({
    action: "wave", age: 0.31, time: 1, mood: "happy", turnIndex: 0, speaking: true,
    listening: false, thinking: false, mouth: 0, lookX: 0, lookY: 0, reduced: false,
  });
  const send = (mouth: number) => portraits.draw(ctx, "mia", { ...frame, mouth }, friendGrowth(12));
  return { worker, ctx, portraits, send };
}

describe("一覧のおともだち", () => {
  it("描画が追いつかないとき、古い口の動きをためずに次の1コマだけを送る", () => {
    const { worker, ctx, portraits, send } = setup();
    expect(send(0.2)).toBe(false);
    send(0.65);
    send(0.9);
    expect(worker.postMessage).toHaveBeenCalledTimes(1);
    const image = { close: vi.fn() };
    worker.onmessage({ data: { image, friend: "mia" } });
    expect(image.close).toHaveBeenCalledOnce();
    expect(ctx.drawImage).toHaveBeenCalledOnce();
    expect(ctx.canvas.dataset.view).toBe("3d");
    expect(worker.postMessage.mock.calls.map(([f]) => f.pose.mouth)).toEqual([0.2, 0.9]);
    expect(send(0.5)).toBe(true);
    portraits.dispose();
    worker.onmessage({ data: { image, friend: "mia" } });
    expect(image.close).toHaveBeenCalledTimes(2);
    expect(ctx.drawImage).toHaveBeenCalledOnce();
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it("3Dが使えなくなったら通信をやめ、2Dでのあいさつに切り替えられる", () => {
    const { worker, send } = setup();
    send(0.5);
    worker.onmessage({ data: null });
    expect(send(0.9)).toBe(false);
    expect(worker.postMessage).toHaveBeenCalledOnce();
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it("非対応のブラウザでは描画用スレッドを作らない", () => {
    vi.stubGlobal("OffscreenCanvas", undefined);
    expect(createPortraits()).toBeUndefined();
  });
});
