import type * as THREE from "three";
import { friendGrowth, type FriendGrowth } from "@/lib/englishTalk/friendship";
import type { FriendPose } from "./motion";
import { addStar, rings, type ToyShapes } from "./shapes";
import { accent, metal, satin } from "./surface";

const GOLD = metal("#ffbd37");
const SIDES = [-1, 1] as const;

/** 新しいかざりが少し弾んでから、保存した大きさにおさまる。 */
export function revealScale(start: number, end: number, progress: number) {
  if (progress >= 1 || start === end) return end;
  const t = Math.min(1, Math.max(0, (progress - 0.109) / 0.818)) - 1;
  const ease = 1 + 2.54 * t ** 3 + 1.54 * t ** 2;
  return Math.max(0.001, start + (end - start) * ease);
}

function blossom(head: THREE.Group, kit: ToyShapes, safari: boolean) {
  const pin = kit.pivot(head, 0.604, safari ? 0.275 : 0.4, 0.681);
  pin.rotation.y = 0.438;
  pin.rotation.z = -0.138;
  const petals = Array.from({ length: 5 }, (_, i) => {
    const petal = kit.pivot(pin);
    petal.rotation.z = -i * Math.PI * 0.4;
    kit.oval(petal, accent, 0, 0.122, 0.035, 0.096, 0.125, 0.063);
    kit.oval(petal, satin("#fff0d9"), 0, 0.097, 0.092, 0.014, 0.048, 0.008);
    return petal;
  });
  kit.oval(pin, GOLD, 0, 0, 0.106, 0.098, 0.098, 0.066);
  kit.oval(pin, satin("#fff7a9"), 0, 0, 0.137, 0.062, 0.062, 0.051);
  return (growth: FriendGrowth, pose: FriendPose) => {
    pin.visible = growth.flower > 0;
    petals.forEach((petal, i) => {
      petal.visible = i < growth.flower || growth.flower === 4;
      const fresh = growth.total <= 4 && i >= growth.flower - 1;
      petal.scale.setScalar(fresh ? revealScale(0, 1, pose.reveal) : 1);
    });
    pin.scale.setScalar(0.724 + growth.flower * 0.069 + pose.hop * 0.507);
  };
}

function makeCrown(head: THREE.Group, kit: ToyShapes, safari: boolean) {
  const crown = kit.pivot(head, -0.069, 0, safari ? 0.154 : 0.34);
  const base = safari ? 1.126 : 0.912;
  crown.rotation.z = 0.089;
  const band = rings(7, 70, (a, row) => {
    const tip = (0.5 + 0.5 * Math.cos(5 * a)) ** 2;
    const [r, y] = [[0, 0], [0.298, 0.01], [0.306, 0.102], [0.334, 0.162 + 0.141 * tip],
      [0.31, 0.165 + 0.141 * tip], [0.286, 0.088], [0.251, 0.047], [0, 0.05]][row];
    return [r * Math.sin(a), y, r * Math.cos(a), row > 4 ? 0.67 : 1];
  });
  kit.part(crown, band, GOLD);
  kit.lathe(crown, metal("#ffd974"), [[0.298, 0], [0.316, 0.014], [0.316, 0.05], [0.298, 0.063]]);
  for (let i = 0; i < 5; i++) {
    const a = 2 * Math.PI * i / 5;
    const marker = kit.pivot(crown);
    marker.rotation.y = a;
    kit.oval(marker, accent, 0, 0.316, 0.323, 0.048, 0.048, 0.048);
    kit.oval(marker, accent, 0, 0.158, 0.327, 0.041, 0.056, 0.021);
    kit.oval(marker, "#fff9d9", -0.016, 0.178, 0.346, 0.011, 0.015, 0.009);
  }
  return (growth: FriendGrowth, pose: FriendPose) => {
    crown.visible = growth.crownScale > 0;
    crown.scale.setScalar(growth.crownScale);
    crown.position.y = base + pose.hop * 0.176;
  };
}

function makeRibbon(body: THREE.Group, kit: ToyShapes) {
  const ribbon = kit.pivot(body, 0, 1.551, 0.358);
  for (const s of SIDES) {
    kit.oval(ribbon, accent, s * 0.137, 0.016, 0, 0.14, 0.103, 0.072).rotation.z = s * 0.37;
    kit.tuft(ribbon, accent, [[s * 0.023, 0.01, -0.026], [s * 0.106, -0.112, -0.013],
      [s * 0.184, -0.193, 0.028]], 0.066, 0.022, 0.26);
    kit.oval(ribbon, satin("#ffe7e3"), s * 0.118, 0.014, 0.066, 0.058, 0.009, 0.009).rotation.z = s * 0.17;
  }
  addStar(ribbon, kit, GOLD, 0.099, 0, 0, 0.092);
  return ribbon;
}

function makeWings(body: THREE.Group, kit: ToyShapes) {
  return SIDES.map((s) => {
    const wing = kit.pivot(body, s * 0.225, 1.31, -0.296);
    kit.oval(wing, satin("#ffeadc"), 0, -0.013, 0.034, 0.132, 0.144, 0.114);
    for (let i = 0; i < 4; i++) {
      const len = 1.022 - i * 0.11;
      kit.tuft(wing, satin(i === 1 ? "#ffddf9" : "#fffbed"), [[s * 0.036, 0.016, 0], [s * 0.399, 0.077 - i * 0.102, i * 0.033],
        [s * len * 0.82, 0.217 - i * 0.158, i * 0.048], [s * len, 0.48 - i * 0.211, i * 0.026]], 0.159, 0.082, 0.57);
    }
    kit.oval(wing, satin("#ffeef7"), s * 0.339, 0, 0.139, 0.263, 0.152, 0.069);
    addStar(wing, kit, accent, 0.105, s * 0.684, 0.132, 0.153);
    return wing;
  });
}

/** ハートが増えたときは新しい飾りだけが大きくなり、回ったときは髪・襟・背中に追従。 */
export function makeKeepsakes(body: THREE.Group, head: THREE.Group, kit: ToyShapes, safari: boolean) {
  const flower = blossom(head, kit, safari);
  const ribbon = makeRibbon(body, kit);
  const wings = makeWings(body, kit);
  const crown = makeCrown(head, kit, safari);
  return (growth: FriendGrowth, pose: FriendPose) => {
    const progress = pose.reveal;
    if (progress < 1 && growth.total > 0) {
      const last = friendGrowth(growth.total - 1);
      growth = {
        ...growth,
        ribbonScale: revealScale(last.ribbonScale, growth.ribbonScale, progress),
        wingScale: revealScale(last.wingScale, growth.wingScale, progress),
        crownScale: revealScale(last.crownScale, growth.crownScale, progress),
      };
    }
    kit.material.uniforms.charm.value.set(growth.color).convertLinearToSRGB();
    kit.material.uniforms.highlight.value = progress < 1 ? Math.sin(Math.PI * progress) ** 2 : 0;
    flower(growth, pose);
    ribbon.visible = growth.ribbonScale > 0;
    ribbon.scale.setScalar(growth.ribbonScale);
    ribbon.rotation.z = 0.05 * pose.step;
    wings.forEach((wing, i) => {
      wing.visible = growth.wingScale > 0;
      wing.scale.setScalar(growth.wingScale);
      wing.rotation.y = SIDES[i] * (0.065 + pose.flutter * 0.28);
      wing.rotation.z = SIDES[i] * (pose.flutter * 0.209 - 0.054);
    });
    crown(growth, pose);
  };
}
