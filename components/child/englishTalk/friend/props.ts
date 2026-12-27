import * as THREE from "three";
import type { HandItem } from "./handItem";
import { fruitModel } from "./produce";
import { plushToy } from "./miniToys";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { addStar, type Point, type ToyShapes } from "./shapes";
import { gloss, metal, satin } from "./surface";

const RED = "#fb3147";
const BLUE = "#1f74ed";
const WHITE = "#fffef4";

export function buildProp(group: THREE.Group, kit: ToyShapes, name: HandItem) {
  const { part, oval, pivot, lathe, cord } = kit;
  function block(parent: THREE.Group, color: string, x: number, y: number, z: number, w: number, h: number, d: number, radius = 0.017) {
    return part(parent, new RoundedBoxGeometry(w, h, d, radius > 0.04 ? 2 : 1, radius), color, x, y, z);
  }
  function pencil(color: string, angle: number, x = 0) {
    const stick = pivot(group, x, 0, 0);
    stick.rotation.z = angle;
    lathe(stick, satin(color), [[0, -0.127], [0.071, -0.127], [0.071, 0.397], [0, 0.397]], 1, 6);
    lathe(stick, "#ffe2b0", [[0.071, 0.396], [0.026, 0.504]], 1, 6);
    lathe(stick, color, [[0.027, 0.502], [0.004, 0.573], [0, 0.575]], 1, 6);
    lathe(stick, metal("#fbc668"), [[0, -0.158], [0.074, -0.158], [0.074, -0.13], [0.072, -0.121],
      [0.074, -0.116], [0.074, -0.087], [0, -0.087]], 1, 16);
    lathe(stick, "#ff849d", [[0, -0.218], [0.059, -0.215], [0.07, -0.202], [0.07, -0.153]], 1, 14);
    cord(stick, WHITE, [[-0.032, 0.052, 0.053], [-0.032, 0.324, 0.053]], 0.007);
    return stick;
  }
  switch (name) {
    case "lion":
    case "panda":
    case "giraffe":
    case "elephant":
    case "puppy": {
      const head = plushToy(group, kit, name);
      return (flutter: number) => {
        head.rotation.y = flutter * 0.291;
        head.rotation.z = 0.16 * flutter - 0.132;
      };
    }
    case "tote": {
      const bag = pivot(group, 0, 0.152, 0);
      for (const s of [-1, 1]) {
        const z = 0.076 * s;
        cord(bag, "#a56034", [[-0.118, 0.162, z], [-0.108, 0.319, z], [0, 0.387, z],
          [0.108, 0.319, z], [0.118, 0.162, z]], 0.019, false, 18);
      }
      block(bag, "#f5b35e", 0, 0, 0, 0.517, 0.45, 0.219);
      block(bag, "#f8cc90", 0, 0.156, 0, 0.526, 0.095, 0.229);
      for (const s of [-1, 1]) {
        oval(bag, "#549643", 0.048 * s, -0.032, 0.113, 0.047, 0.103, 0.017).rotation.z = -s * 0.604;
      }
      break;
    }
    case "left":
    case "restroom": {
      const sign = pivot(group, 0, 0.229, 0.01);
      block(sign, "#885342", 0, -0.168, -0.067, 0.062, 0.464, 0.054);
      block(sign, WHITE, 0, 0, 0, 0.61, 0.472, 0.067, 0.052);
      block(sign, "#147aae", 0, 0, 0.033, 0.565, 0.431, 0.044, 0.044);
      if (name === "left") {
        block(sign, WHITE, 0, 0, 0.062, 0.411, 0.074, 0.026);
        for (const s of [-1, 1]) block(sign, WHITE, -0.132, 0.068 * s, 0.063, 0.226, 0.077, 0.024).rotation.z = s * 0.788;
      } else {
        for (const s of [-1, 1]) {
          oval(sign, WHITE, 0.132 * s, 0.117, 0.059, 0.046, 0.046, 0.018);
          block(sign, WHITE, 0.132 * s, -0.006, 0.062, 0.132, 0.128, 0.019);
          for (const leg of [-1, 1]) block(sign, WHITE, s * 0.132 + leg * 0.031, -0.099, 0.062, 0.039, 0.124, 0.019);
        }
      }
      break;
    }
    case "pencils": {
      const red = pencil(RED, 0.099, -0.059);
      const blue = pencil(BLUE, -0.331, 0.05);
      return (_flutter: number, lift: number) => {
        // 軸に沿って滑らせ、傾きや高さにかかわらず指の中心を通す。
        red.rotation.z = 0.048 - 0.094 * lift;
        blue.rotation.z = -0.296 - 0.131 * lift;
        red.position.y = 0.112 * lift;
        blue.position.y = -red.position.y;
        red.position.x = -0.064 - (red.position.y + 0.054) * Math.tan(red.rotation.z);
        blue.position.x = 0.064 - (blue.position.y + 0.054) * Math.tan(blue.rotation.z);
      };
    }
    case "redPencil": pencil(RED, -0.261); break;
    case "bluePencil": pencil(BLUE, -0.261); break;
    case "pencil": pencil("#ffbc19", -0.251); break;
    case "books":
      [BLUE, "#22b67b", RED].forEach((color, i) => {
        const book = pivot(group, 0, 0.043 + i * 0.139, 0);
        book.rotation.y = i % 2 === 1 ? 0.16 : -0.11;
        block(book, color, 0, 0, 0, 0.475, 0.124, 0.358);
        block(book, WHITE, 0.029, 0, 0.027, 0.436, 0.078, 0.329);
        block(book, "#ffd05d", 0.126, -0.026, 0.195, 0.041, 0.074, 0.014);
      });
      break;
    case "ball":
    case "baseball": {
      const baseball = name === "baseball";
      const ball = pivot(group, 0, 0.194, 0.036);
      oval(ball, baseball ? WHITE : gloss(RED), 0, 0, 0, 0.242, 0.242, 0.242);
      if (baseball) {
        for (const side of [-1, 1]) {
          const point = (t: number, shift = 0): Point => {
            const x = (0.092 + 0.044 * (1 - Math.cos(t * 2))) * side + shift;
            const r = Math.sqrt(0.242 ** 2 - x * x);
            return [x, Math.sin(t) * r, Math.cos(t) * r];
          };
          cord(ball, "#dc333a", Array.from({ length: 33 }, (_, i) => point(i * Math.PI / 16)), 0.009, false, 40);
          for (let j = -4; j < 5; j++) {
            const t = j * 0.245;
            cord(ball, RED, [point(t + 0.071, -0.028), point(t), point(t + 0.069, 0.028)], 0.008, false, 4);
          }
        }
        ball.rotation.z = 0.38;
      } else {
        oval(ball, "#ffb6ae", -0.082, 0.128, 0.179, 0.068, 0.027, 0.012).rotation.set(-0.57, -0.41, 0.442);
      }
      break;
    }
    case "cupcake": {
      const cake = pivot(group, 0, -0.025, 0.041);
      lathe(cake, satin("#f883ae"), [[0, 0], [0.14, 0], [0.192, 0.204], [0.177, 0.226], [0, 0.226]]);
      for (let i = 0; i < 18; i++) {
        const a = Math.PI * i / 9;
        const rib = pivot(cake);
        rib.rotation.y = a;
        oval(rib, "#ffd6c8", 0, 0.111, 0.164, 0.016, 0.1, 0.015).rotation.x = 0.252;
      }
      oval(cake, "#c3783c", 0, 0.225, 0, 0.207, 0.08, 0.207);
      for (let tier = 0; tier < 3; tier++) {
        const r = 0.192 - 0.041 * tier;
        oval(cake, "#fff7e7", 0.012 * (tier - 1), 0.279 + tier * 0.068, 0, r, 0.067, r);
      }
      oval(cake, gloss("#eb3151"), 0.035, 0.497, 0.023, 0.082, 0.093, 0.082);
      cord(cake, "#659f50", [[0.044, 0.567, 0], [0.06, 0.605, 0], [0.118, 0.642, 0]], 0.012);
      break;
    }
    case "water":
    case "juice": {
      const drink = pivot(group, 0.016, 0.109, 0.025);
      const juice = name === "juice";
      lathe(drink, gloss(juice ? "#ff9012" : "#49c8ff"), [[0, -0.169], [0.13, -0.169], [0.178, 0.22], [0, 0.22]]);
      lathe(drink, WHITE, [[0.134, -0.164], [0.135, -0.136]]);
      if (juice) {
        lathe(drink, WHITE, [[0.163, 0.198], [0.194, 0.214], [0.193, 0.244], [0.158, 0.25], [0.145, 0.279], [0, 0.279]]);
        cord(drink, RED, [[0.036, 0.274, 0], [0.049, 0.417, 0], [0.125, 0.488, 0]], 0.023);
        oval(drink, "#fff3c0", 0, 0.027, 0.151, 0.112, 0.112, 0.021);
        oval(drink, "#ff8122", 0, 0.021, 0.169, 0.077, 0.077, 0.019);
        oval(drink, "#5ba951", 0.048, 0.101, 0.181, 0.046, 0.021, 0.009).rotation.z = 0.56;
      } else {
        lathe(drink, "#d7f8ff", [[0.177, 0.191], [0.189, 0.216], [0.185, 0.278], [0.173, 0.279], [0.172, 0.218]]);
        for (let i = 0; i < 3; i++) {
          block(drink, "#b0effd", 0.089 * (i - 1), 0.224, (i % 2) * 0.06, 0.103, 0.097, 0.104)
            .rotation.set(i * 0.36, 0.36, i * 0.72);
        }
        oval(drink, "#e7faff", 0, 0.026, 0.153, 0.067, 0.067, 0.024);
        part(drink, new THREE.ConeGeometry(0.068, 0.121, 14), "#e7faff", 0, 0.107, 0.153);
      }
      break;
    }
    case "yellowBag":
    case "blueBag": {
      const yellow = name === "yellowBag";
      const color = yellow ? "#ffc720" : BLUE;
      const piping = yellow ? "#bc632b" : "#194693";
      const bag = pivot(group, 0, 0.164, 0.054);
      bag.rotation.set(-0.126, -0.218, 0.027);
      for (const side of [-1, 1]) {
        cord(bag, piping, [[0.14 * side, 0.204, -0.081], [0.209 * side, 0.09, -0.246],
          [0.251 * side, -0.127, -0.19], [0.183 * side, -0.209, -0.086]], 0.043);
        block(bag, piping, side * 0.175, 0.109, 0.147, 0.046, 0.164, 0.037);
        block(bag, "#ffe9bd", side * 0.175, 0.079, 0.174, 0.06, 0.041, 0.019);
      }
      cord(bag, piping, [[-0.106, 0.238, 0], [-0.086, 0.345, 0], [0, 0.363, 0],
        [0.086, 0.345, 0], [0.106, 0.238, 0]], 0.028);
      block(bag, color, 0, 0, 0, 0.518, 0.572, 0.263, 0.109);
      block(bag, color, 0, 0.162, 0.072, 0.512, 0.243, 0.154, 0.054);
      block(bag, piping, 0, -0.117, 0.116, 0.408, 0.212, 0.15, 0.054);
      block(bag, color, 0, -0.124, 0.128, 0.395, 0.184, 0.146, 0.045);
      addStar(bag, kit, satin(WHITE), 0.081, 0, 0.148, 0.15);
      cord(bag, piping, [[-0.165, -0.076, 0.203], [0.167, -0.076, 0.203]], 0.009);
      oval(bag, metal("#ffd779"), 0.111, -0.11, 0.218, 0.016, 0.044, 0.016);
      break;
    }
    case "paper":
      block(group, "#ebf5ff", -0.03, 0.174, 0, 0.377, 0.507, 0.017).rotation.z = -0.189;
      break;
    case "plane": {
      const airplane = pivot(group, -0.032, 0.216, 0);
      airplane.rotation.set(0.801, 0.122, 0.436, "ZXY");
      cord(airplane, "#5e84c8", [[-0.223, 0.01, 0], [0.401, 0.006, 0]], 0.012);
      for (const side of [-1, 1]) {
        const wing = new THREE.BufferGeometry();
        wing.setAttribute("position", new THREE.Float32BufferAttribute([
          0.407, 0, 0, -0.297, 0.082, 0.29 * side, -0.207, 0, 0,
          0.407, 0, 0, -0.207, 0, 0, -0.207, -0.147, 0.021 * side,
        ], 3));
        wing.setIndex([0, 1, 2, 3, 4, 5]);
        part(airplane, wing, side > 0 ? WHITE : "#82b6f7");
        const underside = wing.clone();
        underside.setIndex([2, 1, 0, 5, 4, 3]);
        part(airplane, underside, side > 0 ? "#82b6f7" : WHITE);
      }
      break;
    }
    default: fruitModel(group, kit, name);
  }
}

/** 同じ場面の小物は必要になったときだけ作り、手を上げても一緒に動かす。 */
export function propHolder(parent: THREE.Group, kit: ToyShapes) {
  const built = new Map<HandItem, { group: THREE.Group; move: ReturnType<typeof buildProp> }>();
  let current: ReturnType<typeof built.get>;
  return (name: HandItem | undefined, flutter: number, pencilLift: number) => {
    if (current) current.group.visible = false;
    if (!name) {
      current = undefined;
      return;
    }
    current = built.get(name);
    if (!current) {
      const group = kit.pivot(parent, 0, -0.032, 0.12);
      const move = buildProp(group, kit, name);
      kit.batch(group);
      current = { group, move };
      built.set(name, current);
    }
    current.group.visible = true;
    current.group.rotation.z = (name === "plane" ? 0.216 : 0.032) * flutter;
    current.move?.(flutter, pencilLift);
  };
}
