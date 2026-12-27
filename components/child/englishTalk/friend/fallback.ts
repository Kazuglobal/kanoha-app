import type { FriendId } from "@/lib/englishTalk/sceneThemes";
import type { FriendGrowth } from "@/lib/englishTalk/friendship";
import { faceFrame, paintFace, PERSONAS } from "./face";
import { HEAD_HEIGHT } from "./rig";
import type { ArmPose, FriendPose } from "./motion";
import { toyAnimals, type HandItem } from "./handItem";
import { FRUIT_INFO } from "@/lib/englishTalk/context";

/** WebGL 非対応の端末でも、まばたき・口・ひじ・ハイタッチ・成長を同じ時間で動かす。 */
export function paintFriend(
  ctx: CanvasRenderingContext2D, friend: FriendId, size: number, pose: FriendPose, growth: FriendGrowth,
  item?: HandItem, portrait = false, safari = false, feet?: number,
) {
  const { width, height } = ctx.canvas;
  const { trim, skin, hair, strand } = PERSONAS[friend];
  const shirt = safari ? "#ffe9cc" : PERSONAS[friend].shirt;
  const shoes = safari ? "#955937" : PERSONAS[friend].shoes;
  const skirt = safari ? "#c39160" : PERSONAS[friend].skirt;
  const shorts = friend === "riku" || friend === "fuwari";
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2, portrait ? height * 0.55 + size * HEAD_HEIGHT : height - (feet ?? size * 0.04));
  ctx.scale(size, size);
  function oval(x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    if (rx + ry > 0.286) {
      const light = ctx.createRadialGradient(x - 0.29 * rx, y - 0.41 * ry, 0, x, y, Math.max(rx, ry));
      light.addColorStop(0, "#fff1da3c");
      light.addColorStop(0.55, "#fff0e400");
      light.addColorStop(1, "#320f492d");
      ctx.fillStyle = light;
      ctx.fill();
    }
  }
  function arm(side: number, arm: ArmPose) {
    ctx.save();
    ctx.translate(side * 0.33, -1.401);
    ctx.rotate(-side * arm.spread);
    oval(0, 0.143, 0.15, 0.25, shirt);
    ctx.translate(0, 0.296);
    ctx.rotate(-side * arm.bend);
    oval(0, 0.12, 0.135, 0.207, shirt);
    oval(0, 0.24, 0.119, 0.069, trim);
    ctx.translate(0, 0.334);
    if (side === -1) ctx.scale(1 + pose.touch, 1 + pose.touch);
    oval(0, 0.021, 0.119, 0.14, skin);
    oval(-side * 0.108, 0.01, 0.056, 0.09, skin, side * 0.7);
    for (let i = -1.5; i < 2; i++) {
      oval(i * 0.051, 0.083 + arm.palm * 0.056, 0.035, 0.086, skin, -i * 0.18);
    }
    ctx.restore();
  }
  oval(0, -0.027, 0.588, 0.06, "#52304b38");
  ctx.translate(0, -pose.hop + pose.dip);
  ctx.save();
  ctx.scale(1, 1.245);
  for (const side of [-1, 1]) {
    const lift = Math.max(0, side * pose.step);
    ctx.save();
    ctx.translate(0.17 * side, -0.794);
    ctx.rotate(-side * (0.06 + lift));
    oval(0, 0.23, 0.12, 0.29, skin);
    oval(0, 0.55, 0.105, 0.169, "#fffdf7");
    oval(0, 0.511, 0.118, 0.041, trim);
    oval(side * 0.033, 0.66, 0.149, 0.128, shoes);
    oval(side * 0.04, 0.731, 0.157, 0.047, "#fffdfb");
    ctx.restore();
  }
  ctx.restore();
  ctx.translate(0, -pose.breathe - 0.228);
  ctx.rotate(-pose.sway);
  if (growth.wingScale) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(0.24 * side, -1.18);
      ctx.scale(growth.wingScale, growth.wingScale);
      ctx.translate(-0.24 * side, 1.18);
      for (let i = 0; i < 3; i++) {
        oval(side * (0.725 - i * 0.072), -1.35 + i * 0.171, 0.474 - i * 0.064, 0.129,
          i === 1 ? "#edd6ff" : "#fff", -side * (0.46 + pose.flutter * 0.133));
      }
      ctx.restore();
    }
  }
  oval(0, -0.793, 0.409, 0.203, skirt);
  if (shorts) {
    for (const side of [-1, 1]) {
      oval(side * 0.184, -0.696, 0.192, 0.207, skirt);
      oval(side * 0.184, -0.569, 0.191, 0.052, skirt);
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(-0.333, -0.984);
    ctx.lineTo(-0.49, -0.585);
    ctx.lineTo(0.49, -0.585);
    ctx.lineTo(0.333, -0.984);
    ctx.fillStyle = skirt;
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(-0.489, -0.614, 0.978, 0.04);
  }
  oval(0, -1.196, 0.424, 0.456, shirt);
  const coat = safari ? "#d4a26e" : shirt;
  if (friend !== "fuwari" || safari) {
    ctx.fillStyle = friend === "mia" ? "#a4c3af" : friend === "riku" ? "#ffda5c" : "#fff8e3";
    ctx.fillRect(-0.201, -1.533, 0.402, 0.68);
    if (friend === "hinata") for (let i = 0; i < 6; i++) {
      ctx.fillStyle = "#5375a1";
      ctx.fillRect(-0.182, -1.436 + i * 0.107, 0.365, 0.014);
    }
    for (const side of [-1, 1]) {
      oval(side * 0.288, -1.193, 0.158, 0.428, coat);
      oval(side * 0.274, -1.018, 0.092, 0.092, coat);
    }
    for (let j = 0; j < 3; j++) oval(0.166, -0.971 - 0.176 * j, 0.032, 0.033, "#995a3b");
    if (safari) for (const s of [-1, 1]) oval(0.079 * s, -1.347, 0.05, 0.145, "#779449", -s * 0.63);
  } else {
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      oval(side * 0.174, -0.972 - i * 0.079, 0.039, 0.066, trim, (i % 2 ? 1 : -1) * 0.643);
    }
  }
  if (growth.ribbonScale) {
    ctx.save();
    ctx.translate(0, -1.284);
    ctx.scale(growth.ribbonScale, growth.ribbonScale);
    ctx.translate(0, 1.284);
    for (const side of [-1, 1]) oval(side * 0.137, -1.284, 0.16, 0.092, growth.color, -side * 0.251);
    oval(0, -1.284, 0.078, 0.078, "#ffdb22");
    ctx.restore();
  }

  ctx.save();
  ctx.translate(pose.turn * 0.32, -HEAD_HEIGHT + 0.228 + pose.lean * 0.34 + (pose.nod - 0.07) * 0.34);
  ctx.rotate(-pose.headTilt);
  oval(0, -0.115, 0.89, 0.842, hair);
  if (friend === "fuwari" || friend === "hinata") {
    for (const side of [-1, 1]) oval(side * 0.613, -0.014, 0.377, 0.761, hair, -side * 0.069);
  }
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.77, 0.743, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(-0.77, -0.743);
  ctx.scale(1.54 / 256, 1.486 / 256);
  paintFace(ctx, friend, faceFrame(pose));
  ctx.restore();

  for (const side of [-1, 1]) {
    oval(side * 0.766, 0.111, 0.094, 0.141, skin);
    if (friend === "mia") {
      oval(side * 0.731, -0.508, 0.382, 0.4, hair);
      for (let i = 0; i < 13; i++) {
        const a = i * 0.493;
        oval(side * 0.792 + 0.291 * Math.sin(a), -0.606 + 0.299 * Math.cos(a), 0.129, 0.135, i % 3 ? hair : strand);
      }
      ctx.strokeStyle = "#ffcc81";
      ctx.lineWidth = 0.024;
      ctx.beginPath();
      ctx.arc(side * 0.312, 0.11, 0.238, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(side * 0.073, 0.101);
      ctx.lineTo(0, 0.079);
      ctx.stroke();
      oval(side * 0.845, 0.202, 0.043, 0.046, "#ffca5b");
    } else if (friend !== "riku") {
      oval(side * 0.778, -0.029, 0.161, 0.655, hair, -side * 0.181);
    }
  }
  if (friend === "mia") {
    for (const side of [-1, 1]) {
      oval(side * 0.359, -0.59, 0.494, 0.272, hair, side * 0.27);
      for (let i = 0; i < 6; i++) {
        oval(side * (0.058 + 0.129 * i), -0.397 + i ** 2 * 0.007, 0.087, 0.087, i % 2 ? hair : strand);
      }
    }
  } else if (friend === "riku") {
    oval(0, -0.638, 0.721, 0.327, hair);
    for (let i = -2; i <= 2; i++) oval(i * 0.246 + 0.082, -0.536, 0.151, 0.381, i % 2 ? hair : strand, 0.463);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) oval(side * 0.584, -0.556 + i * 0.164, 0.388, 0.132, hair, -side * 0.136);
    }
  } else {
    for (let i = -3; i <= 3; i++) {
      oval(i * 0.209, -0.594 + 0.022 * i * i, 0.177, 0.332,
        i % 2 ? hair : strand, friend === "hinata" ? -0.08 : 0.43 - 0.21 * i);
    }
    if (friend === "hinata") {
      for (const side of [-1, 1]) oval(-0.614, -0.356, 0.026, 0.127, "#ffdc6a", side * 0.798);
    } else {
      for (const side of [-1, 1]) oval(side * 0.83, -0.083, 0.191, 0.075, strand, -side * 0.59);
    }
  }
  if (safari) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-1, -1.32, 2, 0.72);
    ctx.clip();
    oval(0, -0.697, 0.829, 0.499, "#eec483");
    oval(0, -0.744, 0.865, 0.105, "#81a050");
    ctx.restore();
    oval(0, -0.624, 1.106, 0.124, "#ffdba1");
    for (const s of [-1, 1]) oval(s * 0.547, -0.893, 0.033, 0.036, "#885938");
  }
  if (growth.flower) {
    for (let i = 0; i < (growth.flower === 4 ? 5 : growth.flower); i++) {
      const a = 2 * Math.PI * i / 5;
      oval(0.603 + 0.12 * Math.sin(a), -0.36 - 0.12 * Math.cos(a), 0.101, 0.124, growth.color, a);
    }
    oval(0.603, -0.36, 0.09, 0.09, "#ffcd3a");
  }
  if (growth.crownScale) {
    ctx.save();
    ctx.translate(0, safari ? -1.136 : -0.883);
    ctx.scale(growth.crownScale, growth.crownScale);
    ctx.translate(0, 0.883);
    ctx.fillStyle = "#ffc93b";
    ctx.beginPath();
    ctx.moveTo(-0.264, -0.853);
    ctx.lineTo(-0.326, -1.159);
    ctx.lineTo(-0.128, -1.024);
    ctx.lineTo(0, -1.217);
    ctx.lineTo(0.159, -1.027);
    ctx.lineTo(0.32, -1.147);
    ctx.lineTo(0.277, -0.84);
    ctx.fill();
    oval(0, -0.944, 0.074, 0.074, growth.color);
    ctx.restore();
  }
  ctx.restore();
  arm(-1, pose.left);
  arm(1, item ? { ...pose.right, spread: 0.91, bend: 0.51, palm: 0 } : pose.right);
  if (item) {
    ctx.translate(0.861 + 0.046 * pose.offer, -1.216 - 0.08 * pose.offer);
    ctx.scale(1 + 0.26 * pose.offer, 1 + 0.26 * pose.offer);
    if (item === "pencils" || item === "redPencil" || item === "bluePencil" || item === "pencil") {
      const pencil = (color: string, angle: number, lift = 0) => {
        ctx.save();
        ctx.translate(0, -0.112 * lift);
        ctx.rotate(angle);
        ctx.fillStyle = color;
        ctx.fillRect(-0.057, -0.467, 0.114, 0.613);
        ctx.fillStyle = "#ffdaa0";
        ctx.beginPath();
        ctx.moveTo(-0.057, -0.467);
        ctx.lineTo(0, -0.599);
        ctx.lineTo(0.057, -0.467);
        ctx.fill();
        ctx.restore();
      };
      if (item === "pencils") {
        pencil("#ff3738", -0.24, pose.pencilLift);
        pencil("#186bea", 0.27, -pose.pencilLift);
      } else {
        pencil(item === "redPencil" ? "#ff3738" : item === "pencil" ? "#f6b428" : "#186bea", 0.27);
      }
    } else if (item === "blueBag" || item === "yellowBag") {
      const bagColor = item === "blueBag" ? "#227be9" : "#ffd03f";
      ctx.strokeStyle = "#985633";
      ctx.lineWidth = 0.044;
      ctx.beginPath();
      ctx.arc(0, -0.328, 0.114, Math.PI, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = bagColor;
      ctx.fillRect(-0.24, -0.329, 0.48, 0.45);
      oval(0, -0.204, 0.047, 0.05, "#fff6cf");
      ctx.fillStyle = "#fff";
      ctx.fillRect(-0.147, -0.094, 0.294, 0.031);
    } else {
      const icons: Partial<Record<HandItem, string>> = {
        ball: "🔴", baseball: "⚾", books: "📚", water: "💧", juice: "🧃", paper: "📄", plane: "✈️",
        cupcake: "🧁", left: "⬅️", restroom: "🚻", tote: "🛍️", ...toyAnimals,
      };
      ctx.scale(0.01, 0.01);
      ctx.textAlign = "center";
      ctx.font = "46px sans-serif";
      ctx.fillText(icons[item] ?? FRUIT_INFO.find((f) => f.singular === item)?.emoji ?? "", 0, 4);
    }
  }
  ctx.restore();
}
