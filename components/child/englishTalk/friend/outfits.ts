import type * as THREE from "three";
import type { FriendId } from "@/lib/englishTalk/sceneThemes";
import { PERSONAS } from "./face";
import { rings, type Point, type ToyShapes } from "./shapes";
import { gloss, metal, skinTone } from "./surface";
import { HIP_HEIGHT, LEG_LENGTH } from "./rig";

const SIDES = [-1, 1] as const;
const IVORY = "#fff9e8";
const TAN = "#dcb27a";
const OLIVE = "#83a150";

export function clothesFor(id: FriendId, safari: boolean) {
  const colors = PERSONAS[id];
  return {
    ...colors, jacket: safari ? TAN : colors.shirt,
    cuff: safari ? IVORY : ({ mia: "#efccaf", riku: "#274b94", hinata: "#e49329", fuwari: "#889cd7" })[id],
    bottoms: safari ? "#bd9561" : colors.skirt,
    tee: safari ? IVORY : ({ mia: "#adc8ad", riku: "#ffd547", hinata: IVORY, fuwari: colors.shirt })[id],
    shorts: id === "riku" || id === "fuwari",
    leather: id === "mia" || safari,
    sneaker: safari ? "#955937" : colors.shoes,
  };
}

export type Outfit = ReturnType<typeof clothesFor>;

function jacket(top: THREE.Group, kit: ToyShapes, id: FriendId, colors: Outfit, safari: boolean) {
  const sporty = id === "riku";
  const shirtCurve = sporty ? 0.64 : id === "mia" ? 0.33 : 0.493;
  const profile = [
    [0.389, 1.003, shirtCurve + 0.15, 0.82], [0.429, 1.026, shirtCurve + 0.14, 0.95],
    [0.435, 1.075, shirtCurve + 0.13, 1], [0.411, 1.118, shirtCurve + 0.09, 0.94],
    [0.422, 1.149, shirtCurve + 0.06, 1], [0.387, 1.332, shirtCurve, 1],
    [0.403, 1.568, shirtCurve + 0.014, 1], [0.38, 1.68, shirtCurve + 0.12, 0.98],
    [0.304, 1.758, shirtCurve + 0.14, 0.79], [0.188, 1.79, shirtCurve + 0.14, 0.7],
  ];
  function sample(a: number, row: number): Point {
    const [r, y, gap] = profile[row];
    const angle = gap + a * (1 - gap / Math.PI);
    const drape = 0.009 * Math.sin(7 * angle + 1.3 * y);
    const dx = r + drape * Math.max(0, 1.67 - y) * 2;
    return [Math.sin(angle) * dx, y, Math.cos(angle) * dx * 0.864];
  }
  kit.part(top, rings(profile.length - 1, 39, (a, i) => [...sample(a, i), profile[i][3]], false), colors.jacket);
  for (const s of SIDES) {
    const edge: Point[] = profile.map((_, i) => {
      const [x, y, z] = sample(0, i);
      return [s * x, y, z];
    });
    kit.cord(top, colors.cuff, edge, 0.031, false, 20);
    if (sporty) kit.cord(top, IVORY, edge.map(([x, y, z]) => [x - s * 0.014, y, z + 0.018]), 0.012, false, 20);
    else if (s === 1) for (const row of [4, 5, 6]) {
      const [x, y, z] = edge[row];
      kit.oval(top, gloss("#925544"), x + 0.018, y, z + 0.036, 0.039, 0.04, 0.021);
      kit.oval(top, "#e9aa6e", x + 0.009, y + 0.006, z + 0.053, 0.014, 0.015, 0.006);
    }
    if (safari || id === "hinata") {
      const pocket = kit.pivot(top, s * 0.32, 1.252, 0.217);
      pocket.rotation.y = s * 0.82;
      kit.oval(pocket, colors.jacket, 0, -0.012, 0, 0.109, 0.118, 0.037);
      kit.oval(pocket, colors.cuff, 0, 0.05, 0.025, 0.109, 0.028, 0.02);
    }
  }
}

function sweater(top: THREE.Group, kit: ToyShapes, colors: Outfit) {
  kit.lathe(top, colors.tee, [[0, 1.065], [0.36, 1.072], [0.427, 1.166], [0.391, 1.411],
    [0.391, 1.609], [0.329, 1.697, 0.85], [0.159, 1.787, 0.72], [0, 1.799]], 0.858);
  kit.lathe(top, colors.cuff, [[0.33, 1.042], [0.405, 1.053], [0.404, 1.12], [0.388, 1.132]], 0.89);
  for (const s of SIDES) {
    for (let i = 0; i < 6; i++) {
      const x = s * 0.178;
      const y = 1.183 + i * 0.074;
      kit.oval(top, "#b8cbfe", x, y, 0.337 - Math.min(0.041, i * 0.012),
        0.034, 0.063, 0.028).rotation.z = (i % 2 ? -1 : 1) * 0.69;
    }
    kit.cord(top, colors.trim, [[s * 0.07, 1.114, 0.363], [s * 0.07, 1.344, 0.334],
      [s * 0.07, 1.59, 0.336]], 0.013);
  }
}

function collar(top: THREE.Group, kit: ToyShapes, id: FriendId, colors: Outfit, safari: boolean) {
  kit.oval(top, skinTone(colors.skin), 0, 1.782, 0.006, 0.142, 0.185, 0.147);
  kit.lathe(top, colors.cuff, [[0.281, 1.679, 0.7], [0.294, 1.711, 0.78], [0.23, 1.795, 0.7], [0, 1.801]], 1.02);
  for (const s of SIDES) {
    if (id === "riku") {
      kit.oval(top, "#3559a5", 0, 1.678, -0.17, 0.446, 0.163, 0.336);
      kit.cord(top, IVORY, [[s * 0.188, 1.711, 0.304], [s * 0.158, 1.549, 0.33],
        [s * 0.186, 1.415, 0.334]], 0.016);
      kit.oval(top, metal("#dea55e"), s * 0.185, 1.418, 0.337, 0.021, 0.041, 0.024);
    }
    if (safari || id === "mia") {
      kit.oval(top, safari ? IVORY : colors.trim, s * 0.133, 1.643, 0.267,
        0.141, 0.083, 0.078).rotation.z = s * 0.42;
      if (safari) kit.tuft(top, OLIVE, [[0, 1.586, 0.349], [s * 0.101, 1.495, 0.384],
        [s * 0.179, 1.335, 0.34]], 0.063, 0.028);
    }
  }
  if (safari) kit.oval(top, "#608343", 0, 1.592, 0.336, 0.076, 0.078, 0.055);
}

export function dressTop(top: THREE.Group, kit: ToyShapes, id: FriendId, colors: Outfit, safari: boolean) {
  if (id === "fuwari" && !safari) sweater(top, kit, colors);
  else {
    kit.lathe(top, colors.tee, [[0, 1.051], [0.364, 1.051], [0.379, 1.127], [0.34, 1.366],
      [0.354, 1.611], [0.286, 1.708, 0.83], [0.16, 1.786, 0.7], [0, 1.789]], 0.863);
    if (id === "hinata") {
      for (const y of [1.182, 1.288, 1.394, 1.50, 1.606]) {
        const z = y < 1.2 ? 0.32 : 0.306;
        kit.cord(top, "#546699", [[-0.203, y, z - 0.055], [0, y, z], [0.203, y, z - 0.055]], 0.009);
      }
    } else if (id === "mia") for (const y of [1.22, 1.367, 1.514]) {
      kit.oval(top, IVORY, 0, y, 0.307, 0.022, 0.022, 0.016);
    }
    jacket(top, kit, id, colors, safari);
  }
  collar(top, kit, id, colors, safari);
}

export function skirt(base: THREE.Group, kit: ToyShapes, colors: Outfit) {
  const cloth = kit.pivot(base, 0, HIP_HEIGHT, 0);
  const pleats = colors.leather ? 16 : 8;
  const length = colors.leather ? 0.565 : 0.437;
  const shape = (profile: [number, number, number][]) => rings(profile.length - 1, 80, (a, row) => {
    const [r, distance, darkness] = profile[row];
    const fold = 0.76 * Math.sin(pleats * a) + 0.24 * Math.sin(pleats * a * 2);
    const radius = r + fold * distance * (pleats === 16 ? 0.022 : 0.013);
    return [radius * Math.sin(a), -length * distance + Math.sin(a * 4) * distance * 0.014,
      radius * Math.cos(a) * 0.847, darkness * (0.96 + 0.104 * fold)];
  });
  kit.part(cloth, shape([[0, 0.78, 0.4], [0.51, 1, 0.8], [0.541, 0.989, 1], [0.522, 0.855, 1],
    [0.473, 0.562, 1], [0.388, 0.021, 0.86], [0.34, -0.086, 0.71], [0, -0.09, 0.6]]), colors.bottoms);
  kit.part(cloth, shape([[0.546, 0.944, 1], [0.541, 0.911, 1]]), colors.leather ? "#777096" : "#f6b969");
  if (!colors.leather) {
    kit.cord(cloth, "#f8ba65", [[0, -0.013, 0.338], [0, -0.18, 0.389], [0, -0.389, 0.458]], 0.007);
  }
  return cloth;
}

export function addShorts(hip: THREE.Group, side: number, kit: ToyShapes, colors: Outfit) {
  kit.lathe(hip, colors.bottoms, [[0, -0.286, 0.5], [0.18, -0.308], [0.187, -0.296], [0.188, -0.208],
    [0.196, 0.032, 0.76], [0.172, 0.137, 0.64], [0, 0.171]], 1.458, 20);
  kit.lathe(hip, colors.bottoms, [[0.194, -0.297, 0.86], [0.201, -0.293], [0.201, -0.229], [0.189, -0.217]], 1.463, 20);
  if (colors.bottoms === PERSONAS.riku.skirt) {
    kit.oval(hip, "#828955", side * 0.145, -0.123, 0.15, 0.054, 0.078, 0.085).rotation.y = side * 0.54;
  }
}

export function shoe(knee: THREE.Group, side: number, kit: ToyShapes, colors: Outfit) {
  const ankle = kit.pivot(knee, 0, -LEG_LENGTH, 0);
  const foot = kit.pivot(ankle, 0, 0, 0.034);
  foot.rotation.y = side * 0.145;
  const shoeBody = (profile: [number, number, number][]) => rings(profile.length - 1, 22, (a, j) => {
    const [r, y, z] = profile[j];
    return [r * Math.sin(a) * (1 + 0.057 * Math.cos(a)), y, r * 1.56 * Math.cos(a) + z, j < 2 ? 0.89 : 1];
  });
  const leather = colors.leather;
  kit.part(foot, shoeBody([[0, -0.174, 0.044], [0.144, -0.173, 0.045], [0.166, -0.154, 0.045],
    [0.169, -0.11, 0.045], [0.155, -0.088, 0.045], [0, -0.092, 0.045]]), leather ? "#432637" : IVORY);
  kit.part(foot, shoeBody([[0, -0.111, 0.047], [0.157, -0.105, 0.047], [0.163, -0.046, 0.047],
    [0.151, 0.018, 0.032], [0.133, 0.064, -0.009], [0.125, 0.082, -0.041], [0, 0.082, -0.043]]),
  gloss(colors.sneaker));
  if (leather) {
    kit.cord(foot, "#ae714c", [[-0.128, 0.027, 0.118], [0, 0.084, 0.137], [0.128, 0.027, 0.118]], 0.024);
    kit.oval(foot, metal("#ffcb69"), 0.124 * side, 0.033, 0.128, 0.024, 0.024, 0.019);
  } else {
    kit.oval(foot, IVORY, 0, -0.051, 0.187, 0.147, 0.072, 0.116);
    for (const y of [0.02, 0.066]) kit.cord(foot, IVORY, [[-0.089, y - 0.009, 0.178 - y],
      [0, y + 0.009, 0.184 - y], [0.089, y - 0.009, 0.178 - y]], 0.014, false, 6);
  }
  return ankle;
}
