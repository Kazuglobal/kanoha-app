import type * as THREE from "three";
import type { ToyAnimal } from "./handItem";
import type { ToyShapes } from "./shapes";
import { gloss } from "./surface";

const cream = "#fff8e4";
const ink = "#312535";
const honey = "#ffba44";
const sides = [-1, 1] as const;

/** 手にのる指人形。顔はおともだちと別に小さく振り向く。 */
export function plushToy(parent: THREE.Group, kit: ToyShapes, name: ToyAnimal) {
  const { oval, pivot, cord } = kit;
  const coat = { panda: cream, lion: honey, elephant: "#81b5e1", giraffe: "#ffcd62", puppy: "#eb934a" }[name];
  const trim = { panda: ink, lion: "#d6702c", elephant: "#f5939b", giraffe: "#ad5c28", puppy: cream }[name];
  const tall = name === "giraffe";
  const toy = pivot(parent, 0, 0.098, 0.03);
  toy.scale.setScalar(name === "elephant" || name === "lion" ? 0.827 : 0.915);
  oval(toy, coat, 0, 0, 0, 0.173, 0.183, 0.132);
  oval(toy, cream, 0, -0.023, 0.044, 0.12, 0.114, 0.102);
  const head = pivot(toy, 0, tall ? 0.369 : 0.251, 0.025);
  if (tall) oval(toy, coat, 0, 0.206, 0, 0.083, 0.189, 0.076);
  if (name === "lion") {
    for (let i = 0; i < 11; i++) {
      const a = i * Math.PI * 2 / 11;
      oval(head, trim, 0.232 * Math.sin(a), 0.199 * Math.cos(a), -0.05, 0.111, 0.127, 0.154);
    }
  }
  const trunk = name === "elephant";
  oval(head, coat, 0, 0, 0, 0.249, 0.218, 0.209);
  for (const s of sides) {
    const paw = name === "panda" ? ink : coat;
    oval(toy, paw, s * 0.142, 0.023, 0.066, 0.069, 0.096, 0.079).rotation.z = s * 0.84;
    oval(toy, paw, s * 0.106, -0.111, 0.083, 0.074, 0.068, 0.084);
    if (name === "panda") {
      oval(head, trim, s * 0.177, 0.161, -0.036, 0.09, 0.093, 0.078);
      oval(head, ink, s * 0.109, -0.016, 0.168, 0.072, 0.083, 0.038).rotation.z = s * 0.482;
    } else if (tall) {
      oval(head, trim, s * 0.098, 0.223, 0, 0.031, 0.082, 0.03);
      oval(head, trim, s * 0.098, 0.303, 0, 0.046, 0.046, 0.046);
      oval(head, coat, s * 0.201, 0.126, 0.014, 0.063, 0.109, 0.059).rotation.z = -s * 0.86;
      oval(head, trim, s * 0.176, 0.086, 0.129, 0.037, 0.04, 0.021);
    } else if (trunk) {
      oval(head, coat, 0.229 * s, 0.039, -0.049, 0.135, 0.169, 0.076);
      oval(head, trim, 0.245 * s, 0.032, 0, 0.089, 0.123, 0.041);
    } else {
      oval(head, coat, s * 0.178, 0.163, 0, 0.064, name === "puppy" ? 0.116 : 0.089, 0.072).rotation.z = -s * 0.409;
      oval(head, "#ff9990", s * 0.173, 0.173, 0.06, 0.042, 0.055, 0.023);
    }
    oval(head, gloss(ink), s * 0.104, 0.008, 0.19, 0.035, 0.046, 0.031);
    oval(head, "#fffdf5", s * 0.104 - 0.008, 0.024, 0.222, 0.013, 0.013, 0.009);
    oval(head, "#ff9e92", 0.142 * s, -0.069, 0.156, 0.038, 0.023, 0.013);
  }
  if (trunk) {
    cord(head, coat, [[0, -0.018, 0.177], [0, -0.162, 0.243], [0.064, -0.218, 0.255],
      [0.126, -0.157, 0.261]], 0.054);
    oval(head, "#5590bc", 0.124, -0.16, 0.257, 0.057, 0.026, 0.056);
  } else {
    oval(head, cream, 0, -0.088, 0.17, 0.119, 0.081, 0.071);
    if (tall) {
      for (const s of sides) oval(head, trim, s * 0.037, -0.073, 0.242, 0.016, 0.011, 0.01);
    } else oval(head, ink, 0, -0.058, 0.242, 0.04, 0.027, 0.017);
    cord(head, ink, [[-0.041, -0.105, 0.234], [0, -0.127, 0.232], [0.041, -0.105, 0.234]], 0.009);
  }
  return head;
}
