import type * as THREE from "three";
import type { FruitId } from "@/lib/englishTalk/context";
import type { Point, ToyShapes } from "./shapes";
import { gloss } from "./surface";

const skin: Record<FruitId, string> = {
  apple: "#e32642", orange: "#ff8316", banana: "#ffde32", melon: "#8fc65a", grape: "#8056b7",
  strawberry: "#ff3551", cherry: "#b90d3d", lemon: "#ffdf24", watermelon: "#49ac58", mango: "#ff8e2c",
  peach: "#ff91a4", kiwi: "#ba793d", pineapple: "#f7ad2e", pear: "#b8d64d",
};

export function fruitModel(parent: THREE.Group, kit: ToyShapes, fruit: FruitId) {
  const { pivot, oval, cord, lathe } = kit;
  const g = pivot(parent, 0, 0.186, 0.021);
  const tint = gloss(skin[fruit]);
  const stem = "#77482a";
  const leaf = (x: number, y: number, tilt: number) => {
    oval(g, "#58aa4f", x, y, 0, 0.105, 0.052, 0.039).rotation.z = tilt;
  };
  switch (fruit) {
    case "apple":
    case "peach":
      for (const s of [-1, 1]) {
        oval(g, tint, s * 0.073, 0, 0, 0.166, 0.213, 0.192).rotation.z = -0.284 * s;
      }
      cord(g, stem, [[0, 0.167, 0], [0, 0.261, 0], [-0.024, 0.316, 0]], 0.019);
      leaf(0.082, 0.284, 0.438);
      break;
    case "banana":
      for (const i of [-1, 0, 1]) {
        const b = pivot(g, 0, i * 0.061 - 0.074, -i * 0.081);
        b.rotation.y = i * 0.36;
        const path: Point[] = [[-0.193, 0.132, 0], [-0.1, -0.012, 0], [0.08, -0.039, 0],
          [0.222, 0.062, 0], [0.266, 0.195, 0]];
        cord(b, tint, path, 0.063, false, 17);
        for (const p of [path[0], path[4]]) oval(b, stem, ...p, 0.049, 0.038, 0.051);
      }
      break;
    case "grape":
      for (let i = 0; i < 4; i++) {
        const n = i === 3 ? 1 : 6 - i;
        for (let j = 0; j < n; j++) {
          const a = j * Math.PI * 2 / n + i;
          const r = (3 - i) * 0.049;
          oval(g, gloss(j % 2 ? "#7848ae" : "#9856b4"), Math.cos(a) * r, 0.158 - i * 0.116, Math.sin(a) * r,
            0.086, 0.086, 0.086);
        }
      }
      leaf(0.066, 0.26, 0.36);
      break;
    case "cherry":
      for (const s of [-1, 1]) {
        oval(g, tint, s * 0.132, -0.078, 0.051 * s, 0.136, 0.133, 0.135);
        cord(g, "#547c31", [[s * 0.133, 0.015, 0.051 * s], [s * 0.097, 0.157, 0], [0, 0.256, 0]], 0.013);
      }
      leaf(0.086, 0.247, -0.222);
      break;
    case "pear":
      lathe(g, tint, [[0, -0.21], [0.138, -0.194], [0.192, -0.128], [0.213, -0.042], [0.189, 0.044],
        [0.111, 0.144], [0.083, 0.235], [0, 0.248]]);
      cord(g, stem, [[0, 0.237, 0], [0.022, 0.33, 0]], 0.019);
      leaf(-0.075, 0.286, -0.119);
      break;
    case "strawberry":
    case "pineapple": {
      const berry = fruit === "strawberry";
      if (berry) lathe(g, tint, [[0, -0.223], [0.061, -0.198], [0.16, -0.081], [0.207, 0.026],
        [0.207, 0.119], [0.174, 0.17], [0.056, 0.203], [0, 0.201]]);
      else oval(g, tint, 0, 0, 0, 0.192, 0.232, 0.184);
      for (let i = -2; i <= 2; i++) {
        const h = berry ? 0.193 : 0.266;
        oval(g, i % 2 ? "#4b963f" : "#78b236", 0.051 * i, h, 0, 0.049, berry ? 0.097 : 0.152, 0.041)
          .rotation.z = -(berry ? 0.752 : 0.399) * i;
      }
      for (let i = 0; i < 3; i++) {
        const r = (berry ? [0.145, 0.198, 0.207] : [0.161, 0.189, 0.17])[i];
        for (let j = 0; j < 10; j++) {
          const a = j * Math.PI / 5 + i * 0.31;
          oval(g, "#fff1a7", Math.sin(a) * r, 0.096 * (i - 1), Math.cos(a) * r, 0.014, 0.022, 0.014);
        }
      }
      break;
    }
    case "watermelon":
    case "melon": {
      const stripe = fruit === "melon" ? "#daed91" : "#297339";
      oval(g, tint, 0, 0.014, 0, 0.232, 0.228, 0.231);
      for (let i = 0; i < 9; i++) {
        const a = i * Math.PI * 2 / 9;
        const line = Array.from({ length: 9 }, (_, k): Point => {
          const t = 0.132 + k * 0.351;
          return [Math.sin(a) * Math.sin(t) * 0.229, 0.014 - Math.cos(t) * 0.225, Math.cos(a) * Math.sin(t) * 0.229];
        });
        cord(g, stripe, line, 0.015, true, 13);
      }
      if (fruit === "melon") cord(g, "#59763e", [[0, 0.228, 0], [0, 0.295, 0], [0.139, 0.311, 0]], 0.018);
      break;
    }
    case "kiwi":
      oval(g, tint, 0, 0, 0, 0.219, 0.207, 0.103);
      oval(g, "#95d544", 0, 0, 0.042, 0.199, 0.191, 0.094);
      oval(g, "#fff8b9", 0, 0, 0.118, 0.071, 0.064, 0.023);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        oval(g, "#634030", 0.104 * Math.sin(a), 0.101 * Math.cos(a), 0.119, 0.011, 0.016, 0.009);
      }
      break;
    case "orange":
    case "lemon":
    case "mango":
      oval(g, tint, 0, 0, 0, fruit === "lemon" ? 0.261 : 0.215, fruit === "lemon" ? 0.173 : 0.221, 0.207)
        .rotation.z = 0.342;
      leaf(0.04, 0.241, 0.396);
      if (fruit === "mango") oval(g, "#ff4543", -0.075, 0.094, 0.019, 0.163, 0.154, 0.154);
  }
}
