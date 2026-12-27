import type { FriendId } from "@/lib/englishTalk/sceneThemes";
import type { FriendPose } from "./motion";

export const PERSONAS = {
  fuwari: {
    skin: "#ffe2d4", blush: "#ff8f91", iris: "#a279d0", hair: "#c4b1ca", strand: "#e9d6e0",
    shirt: "#a8baf0", trim: "#cedbff", skirt: "#fff2d8", shoes: "#849fe9",
  },
  hinata: {
    skin: "#ffd2ad", blush: "#ff7968", iris: "#bf682e", hair: "#442729", strand: "#69403b",
    shirt: "#ffbb3e", trim: "#ffda81", skirt: "#4669a1", shoes: "#ffa82b",
  },
  riku: {
    skin: "#eaa471", blush: "#f67452", iris: "#9e522b", hair: "#302129", strand: "#493039",
    shirt: "#3565bb", trim: "#5a8aeb", skirt: "#72794c", shoes: "#e33d36",
  },
  mia: {
    skin: "#ba7654", blush: "#ff816a", iris: "#b37237", hair: "#3d2326", strand: "#593231",
    shirt: "#ffeccf", trim: "#d9e4bd", skirt: "#45456a", shoes: "#824837",
  },
} as const;

export type Persona = (typeof PERSONAS)[FriendId];
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Pigment = string | CanvasGradient;
type Expression = ReturnType<typeof faceFrame>;
const INK = "#391c29";

function spot(c: Ctx, x: number, y: number, rx: number, ry: number, color: Pigment, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}

function glow(c: Ctx, x: number, y: number, width: number, height: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(width, height);
  const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color.slice(0, 7) + "00");
  spot(c, 0, 0, 1, 1, gradient);
  c.restore();
}

function iris(c: Ctx, friend: FriendId, side: number, expression: Expression) {
  const x = -1.1 + expression.gaze * side * 5.8;
  const y = -2 + expression.down * 3;
  c.save();
  c.translate(x, y);
  c.scale(side, 1);
  const color = PERSONAS[friend].iris;
  const gradient = c.createLinearGradient(2, -26, 0, 26);
  gradient.addColorStop(0, "#261522");
  gradient.addColorStop(0.43, friend === "fuwari" ? "#513572" : "#58312d");
  gradient.addColorStop(0.79, color);
  gradient.addColorStop(1, friend === "fuwari" ? "#f9c2ec" : "#ffce75");
  spot(c, 0, 0, 21.8, 26.6, "#341827");
  spot(c, 0, 0, 20, 24.8, gradient);
  // 虹彩の奥の反射と、上まぶたの影。
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.225;
    spot(c, 15.5 * Math.sin(a), 19.1 * Math.cos(a), 0.94, 2.3 + Math.cos(10 * a), "#ffecbb6b", -a);
  }
  spot(c, 0, -2, 11.9, 16, "#2b1726");
  glow(c, 2, -6, 18, 16, "#17112fd1");
  spot(c, 0, -11.5, 16.1, 8, "#fff2fc17", -0.16);
  // 指先を追うときも窓の映り込みは瞳と同じだけ移動させない。
  const offset = expression.gaze * 3.6;
  spot(c, -8.9 - offset, -12, 6.9, 6.5, "#fffdf8");
  spot(c, 1 - offset, -16.1, 2.3, 2.2, "#fffbec");
  spot(c, 10 - offset * 0.36, 7.7, 3.6, 4.2, "#fff9e2");
  spot(c, -5.6, 18.7, 3.4, 1.7, "#fff6d8c5", 0.35);
  c.restore();
}

function lids(c: Ctx, friend: FriendId, side: number, f: Expression) {
  const raise = f.brow * 5.5;
  const boy = friend === "riku";
  c.fillStyle = friend === "fuwari" ? "#986879" : "#41232a";
  c.beginPath();
  c.moveTo(-19, -38 - raise);
  c.bezierCurveTo(-14, -49 - raise, 10, -51 - raise, 20, -37);
  c.quadraticCurveTo(6, boy ? -45 : -47, -16, -34 - raise);
  c.fill();
  if (f.blink >= 0.875) {
    c.beginPath();
    if (f.grin > 0.36) {
      c.moveTo(-22, 6);
      c.bezierCurveTo(-14, -14, 14, -18, 24, 5);
      c.bezierCurveTo(12, -6, -9, -6, -22, 6);
    } else {
      c.moveTo(-23, 2);
      c.bezierCurveTo(-11, 13, 9, 13, 25, 0);
      c.bezierCurveTo(14, 21, -12, 20, -23, 2);
    }
    c.fillStyle = INK;
    c.fill();
    return;
  }
  c.save();
  c.scale(1, boy ? 0.87 : 1);
  // まぶたの間だけをくり抜く。瞳はまばたきの途中も丸いまま。
  const open = 1 - f.blink;
  const drop = f.blink * 7.6;
  c.translate(0, drop);
  c.scale(1, open);
  const white = c.createLinearGradient(0, -24, 0, 20);
  white.addColorStop(0, "#bb8996");
  white.addColorStop(0.44, "#fff9fa");
  white.addColorStop(1, "#fff8eb");
  spot(c, 0, 1.7, 26.5, 26.3, "#ad524c42");
  spot(c, 0, 0.4, 26.7, 25.9, white);
  c.save();
  c.clip();
  c.scale(1, 1 / open);
  c.translate(0, -drop);
  iris(c, friend, side, f);
  c.restore();
  c.fillStyle = INK;
  c.beginPath();
  c.moveTo(-26, 0);
  c.bezierCurveTo(-26, -36, 19, -42, 27, -10);
  c.quadraticCurveTo(29, -9, 34, -13);
  c.quadraticCurveTo(31, -6, 26, -5);
  c.lineTo(25, 4);
  c.bezierCurveTo(19, -29 + 6 * f.blink, -15, -30 + 6 * f.blink, -26, 0);
  c.fill();
  if (!boy) {
    spot(c, 24.4, -18.8, 1.56, 6.4, INK, 0.79);
    spot(c, 18.3, -24, 1.38, 5.8, INK, 0.45);
  }
  c.restore();
}

function paintMouth(c: Ctx, f: Expression) {
  const { grin, mouth, round } = f;
  const width = (14.6 + 6 * grin + 3.6 * mouth) * (1 - 0.444 * round);
  const open = 1.4 + 24 * mouth + grin * 7;
  const y = 189 - 4 * grin;
  glow(c, 128, y + open * 0.7 + 10, width, 4.8, "#ba5b4c45");
  const shade = c.createLinearGradient(0, y - 2, 0, y + open);
  shade.addColorStop(0, "#641d35");
  shade.addColorStop(1, "#ca5166");
  c.beginPath();
  c.moveTo(128 - width, y - 2);
  c.quadraticCurveTo(128, y + 10 - mouth * 18 - round * 10, 128 + width, y - 2);
  c.bezierCurveTo(128 + width * 0.8, y + 6 + open, 128 - width * 0.8, y + 6 + open, 128 - width, y - 2);
  c.closePath();
  c.fillStyle = shade;
  c.fill();
  c.strokeStyle = "#73263c";
  c.lineWidth = 2.65;
  c.stroke();
  c.save();
  c.clip();
  spot(c, 128, y + open * 0.87 + 4, width, open * 0.53, "#ff91a0");
  if (round < 0.52 && (mouth > 0.32 || grin > 0.6)) spot(c, 128, y - 5 - mouth * 4, width * 0.97, 8, "#fffcf4");
  c.restore();
}

/** 顔の曲面に合わせたメイクと表情。2D表示と同じ座標で描き、3Dでは高解像度にする。 */
export function paintFace(ctx: Ctx, friend: FriendId, expression: Expression) {
  const { skin, blush } = PERSONAS[friend];
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 256, 256);
  const shade = ctx.createLinearGradient(0, 58, 0, 131);
  shade.addColorStop(0, "#6f282e7a");
  shade.addColorStop(1, "#ad413700");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 132);
  glow(ctx, 128, 166, 55, 19, blush + "4a");
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(128 + 49 * side, 142);
    ctx.scale(side, 1);
    glow(ctx, 16, 30, 36, 25, blush + "d2");
    glow(ctx, 1, -14, 40, 32, "#82212b40");
    for (let j = 0; j < 3; j++) spot(ctx, 9 + 6.7 * j, 32 - (j % 2) * 5, 1.74, 1.38, "#fff8d5bd");
    lids(ctx, friend, side, expression);
    ctx.restore();
  }
  spot(ctx, 128, 169, 4.6, 2.3, "#7d333647");
  spot(ctx, 126.5, 165.5, 2.4, 1.8, "#fffae7a6");
  paintMouth(ctx, expression);
}

export function faceFrame(pose: FriendPose) {
  return {
    blink: Math.round(pose.blink * 12) / 12, grin: Math.round(pose.smile * 7) / 7,
    mouth: Math.round(pose.mouth * 16) / 16, round: Math.round(pose.round * 8) / 8,
    gaze: Math.round(pose.gaze * 10) / 10,
    down: Math.min(1, Math.round((pose.nod - 0.07) * 32) / 8), brow: Math.round(pose.brow * 5) / 5,
  };
}
