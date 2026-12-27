import * as THREE from "three";
import type { FriendId } from "@/lib/englishTalk/sceneThemes";
import { faceFrame, paintFace, PERSONAS } from "./face";
import { makeHair, safariHat } from "./hair";
import type { FriendPose } from "./motion";
import { HEAD_HEIGHT } from "./rig";
import { rings, type ToyShapes } from "./shapes";
import { Finish, metal, skinTone } from "./surface";

const bump = (x: number, y: number) => Math.exp(-x * x - y * y);

/** 頬・鼻先・眼窩と顎をひとつの曲面でつなぐ。後頭部に表情を映さない。 */
function sculptFace() {
  const geom = rings(52, 80, (a, _, t) => {
    const theta = (t - 0.5) * Math.PI;
    const y = Math.sin(theta);
    const chin = Math.max(0, -y - 0.32);
    const width = 1 - 0.56 * chin ** 1.76;
    const x = Math.sin(a) * Math.cos(theta) * width;
    const d = Math.cos(a) * Math.cos(theta);
    const cheek = bump((Math.abs(x) - 0.48) / 0.29, (y + 0.35) / 0.24);
    const eye = bump((Math.abs(x) - 0.38) / 0.205, (y + 0.109) / 0.213);
    const brow = bump((Math.abs(x) - 0.38) / 0.25, (y - 0.14) / 0.12);
    const nose = bump(x / 0.085, (y + 0.294) / 0.085);
    const lip = bump(x / 0.18, (y + 0.51) / 0.14);
    const offset = 0.047 * cheek + 0.039 * eye + 0.021 * brow + 0.052 * nose + 0.043 * lip;
    const z = d * 0.735 + Math.max(0, d) * (0.205 * (1 - d) + offset);
    return [x * 0.824, y * 0.787, z, 1 - chin * 0.079 - Math.max(0, y - 0.38) * 0.26];
  });
  const { position, uv } = geom.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) / 1.648;
    uv.setXY(i, 0.5 + (position.getZ(i) < 0 ? Math.sign(x) * 0.499 : x), 0.5 + position.getY(i) / 1.574);
  }
  return geom;
}

function roundGlasses(head: THREE.Group, { part, pivot, cord, oval }: ToyShapes) {
  const frame = metal("#663635");
  const rose = metal("#e49960");
  for (const s of [-1, 1]) {
    const rim = pivot(head, s * 0.317, -0.115, 0.812);
    rim.rotation.y = s * 0.205;
    part(rim, new THREE.TorusGeometry(0.256, 0.0165, 8, 48), frame).scale.y = 0.956;
    const glint = part(rim, new THREE.TorusGeometry(0.256, 0.008, 5, 18, 1.29), rose, 0, 0, 0.013);
    glint.rotation.z = 4.08;
    glint.scale.y = 0.96;
    oval(rim, rose, s * 0.268, 0.04, 0, 0.025, 0.026, 0.017);
    cord(head, frame, [[s * 0.57, -0.065, 0.755], [s * 0.694, -0.052, 0.593], [s * 0.825, -0.03, 0.08]], 0.016);
  }
  cord(head, rose, [[-0.072, -0.077, 0.868], [0, -0.038, 0.89], [0.072, -0.077, 0.868]], 0.016);
}

export function makeHead(parent: THREE.Group, kit: ToyShapes, friend: FriendId, safari: boolean) {
  const { pivot, part, oval } = kit;
  const head = pivot(parent, 0, HEAD_HEIGHT, 0.032);
  const { skin, blush } = PERSONAS[friend];
  // 一覧用の小さな顔は Worker で、ステージでは拡大用に倍の解像度で描く。
  const ctx = globalThis.document
    ? document.createElement("canvas").getContext("2d", { alpha: false })!
    : new OffscreenCanvas(256, 256).getContext("2d", { alpha: false })!;
  if (globalThis.document) {
    ctx.canvas.width = ctx.canvas.height = 512;
    ctx.scale(2, 2);
  }
  const tex = new THREE.CanvasTexture(ctx.canvas);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  kit.material.uniforms.faceMap.value = tex;
  part(head, sculptFace(), { color: skin, finish: Finish.face });
  for (const side of [-1, 1]) {
    oval(head, skinTone(skin), side * 0.782, -0.144, -0.016, 0.143, 0.179, 0.124);
    oval(head, skinTone(blush), side * 0.837, -0.14, 0.078, 0.057, 0.093, 0.026);
    oval(head, skinTone(skin), side * 0.819, -0.18, 0.093, 0.045, 0.051, 0.028);
  }
  const moveHair = makeHair(head, kit, friend, safari);
  if (friend === "mia") roundGlasses(head, kit);
  if (safari) safariHat(head, kit);

  let prior = "";
  return {
    head,
    update(pose: FriendPose) {
      const expression = faceFrame(pose);
      kit.material.uniforms.expression.value.set(pose.mouth, pose.smile);
      const key = Object.values(expression).join("/");
      if (key !== prior) {
        paintFace(ctx, friend, expression);
        tex.needsUpdate = true;
        prior = key;
      }
      head.rotation.set(pose.nod - pose.lean * 0.79, pose.turn, pose.headTilt, "YXZ");
      moveHair(pose);
    },
  };
}
