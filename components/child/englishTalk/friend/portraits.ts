import type { FriendId } from "@/lib/englishTalk/sceneThemes";
import type { FriendGrowth } from "@/lib/englishTalk/friendship";
import type { FriendPose } from "./motion";

export interface PortraitRequest {
  friend: FriendId;
  pose: FriendPose;
  growth: FriendGrowth;
}
type Portrait = { friend: FriendId; image: ImageBitmap };
interface Slot {
  ctx: CanvasRenderingContext2D;
  pending?: PortraitRequest;
}

/** 描画中に口の形が何度も変わっても、次に送るのは最新の1コマだけ。 */
export function createPortraits() {
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") return;
  const worker = new Worker(new URL("./portrait.worker.ts", import.meta.url), { type: "module" });
  const drawing = new Map<FriendId, Slot>();
  let closed = false;

  function dispose() {
    closed = true;
    worker.terminate();
    drawing.clear();
  }

  worker.onerror = (event) => {
    event.preventDefault();
    dispose();
  };
  worker.onmessage = ({ data }: MessageEvent<Portrait | null>) => {
    if (!data) return dispose();
    const { friend, image } = data;
    const slot = drawing.get(friend);
    if (slot && !closed) {
      const { ctx } = slot;
      const { width, height } = ctx.canvas;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, 0, 0, width, height);
      ctx.canvas.dataset.view = "3d";
      if (slot.pending) {
        worker.postMessage(slot.pending);
        slot.pending = undefined;
      } else {
        drawing.delete(friend);
      }
    }
    image.close();
  };

  return {
    draw(ctx: CanvasRenderingContext2D, friend: FriendId, pose: FriendPose, growth: FriendGrowth) {
      if (closed) return false;
      const request = { friend, pose, growth };
      const slot = drawing.get(friend);
      if (slot) {
        slot.pending = request;
      } else {
        drawing.set(friend, { ctx });
        worker.postMessage(request);
      }
      return ctx.canvas.dataset.view === "3d";
    },
    dispose,
  };
}

export type Portraits = ReturnType<typeof createPortraits>;
