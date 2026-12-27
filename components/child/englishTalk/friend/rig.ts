import type { FriendPose } from "./motion";

export const HIP_HEIGHT = 1.05;
export const FOOT_HEIGHT = 0.174;
export const LEG_LENGTH = (HIP_HEIGHT - FOOT_HEIGHT) / 2;
export const HEAD_HEIGHT = 2.54;

/** 片足は必ず接地する。腰を落としたぶんだけ膝を曲げ、靴底を水平に戻す。 */
export function calculateFoot(side: -1 | 1, pose: Pick<FriendPose, "step" | "dip">) {
  const dip = Math.max(0, Math.min(pose.dip, LEG_LENGTH));
  const crouch = Math.acos(1 - dip / (2 * LEG_LENGTH));
  const stride = Math.min(1, Math.max(0, pose.step * side));
  const thigh = -crouch - 0.78 * stride;
  const knee = 2 * crouch + 1.39 * stride;
  const ankle = -thigh - knee - 0.23 * stride ** 2;
  return { thigh, knee, ankle };
}

/** 単位はモデルの座標。王冠と羽、靴のぶんの余白を含む。 */
export function fitFigure(width: number, height: number) {
  return Math.max(0, Math.min(width / 2.58, height / 4.04));
}

/** 拡大しても頭のてっぺんを残し、ジャンプでは視点も少し上へ動かす。 */
export function studioCamera(
  width: number, height: number, zoom: number, crown: number, hop: number, safari: boolean, carrying = 0,
) {
  const full = Math.min(width / 2.88, height / (safari ? 4.72 : 4.49));
  // 手をのばしたときは、ほおの横のぬいぐるみまで写す。
  const close = Math.min(width / (2.694 + 0.49 * carrying),
    height / (2.688 + 0.383 * crown + (safari ? 0.29 : 0) + 0.24 * carrying));
  const focus = HEAD_HEIGHT + 0.089 + 0.211 * crown + (safari ? 0.096 : 0) + 0.87 * hop - 0.156 * carrying;
  const feet = height * 0.044;
  return { size: full + (close - full) * zoom, y: feet + (height / 2 - focus * close - feet) * zoom };
}

export const DRAG_THRESHOLD = 8;

export function turnFromDrag(dx: number, width: number) {
  if (width <= 0 || Math.abs(dx) <= DRAG_THRESHOLD) return 0;
  const fraction = (Math.abs(dx) - DRAG_THRESHOLD) / (width * 0.8);
  return Math.sign(dx) * Math.min(1, fraction) * Math.PI;
}

export function dragAxis(dx: number, dy: number) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) <= DRAG_THRESHOLD) return "pending";
  return Math.abs(dx) > Math.abs(dy) * 1.12 ? "rotate" : "scroll";
}

/** 指を離すときに急に動き出さない、振動しないばねの解。 */
export function settleTurn(start: number, seconds: number) {
  const t = Math.max(0, seconds * 10.5);
  const angle = start * (1 + t) * Math.exp(-t);
  return Math.abs(angle) > 0.002 ? angle : 0;
}
