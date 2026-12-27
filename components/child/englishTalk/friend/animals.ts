import type * as THREE from "three";
import type { Miniatures } from "./diorama";

const signs = [-1, 1] as const;
const ink = "#342639";
const milk = "#fff3d8";

function eye(parent: THREE.Group, kit: Miniatures, x: number, y: number, z: number, r: number) {
  kit.ball(parent, ink, x, y, z, r, r * 1.204, r * 0.69);
  kit.ball(parent, "#ffffff", x - r * 0.26, y + r * 0.41, z + r * 0.606, r * 0.311, r * 0.311, r * 0.188);
}

export function elephant(parent: THREE.Group, kit: Miniatures) {
  const { group, bend, ball, tube, shade } = kit;
  const skin = "#81abcc";
  const head = group(parent, 0, 1.423, 0.291);
  shade(parent, 0.197, 0, 2.76, 2.416, 0.73);
  head.rotation.set(-0.108, -0.124, 0.064);
  ball(parent, skin, 0, 0.861, -0.278, 0.831, 0.826, 0.9);
  ball(head, "#97bfe4", 0, 0, 0, 0.794, 0.746, 0.676);
  for (const s of signs) {
    const ear = group(head, s * 0.782, 0.013, -0.11);
    ear.rotation.y = -s * 0.239;
    ear.rotation.z = -s * 0.27;
    ball(ear, skin, 0, 0, 0, 0.608, 0.66, 0.203);
    ball(ear, "#faaea7", s * 0.026, -0.025, 0.114, 0.498, 0.503, 0.101);
    eye(head, kit, s * 0.31, 0.053, 0.611, 0.076);
    ball(head, "#ffb4ad", s * 0.447, -0.079, 0.553, 0.104, 0.066, 0.037);
    bend(head, milk, [[s * 0.177, -0.309, 0.586], [s * 0.222, -0.404, 0.681],
      [s * 0.281, -0.352, 0.787]], 0.049, 6);
    for (const z of [-0.61, 0.234]) {
      tube(parent, skin, s * 0.444, 0.469, z, 0.239, 0.938, 0.263);
      for (const x of [-0.111, 0, 0.111]) ball(parent, milk, s * 0.444 + x, 0.069, z + 0.208, 0.055, 0.064, 0.051);
    }
  }
  bend(head, "#8eb6da", [[0, 0.014, 0.57], [-0.021, -0.186, 0.782], [0.017, -0.592, 0.869],
    [0.262, -0.702, 1.039], [0.44, -0.516, 1.041]], 0.14, 26);
  for (let i = 0; i < 3; i++) ball(head, "#769bc0", -0.013, -0.126 - i * 0.082, 0.889 + i * 0.029, 0.065, 0.009, 0.014);
  const snout = group(head, 0.45, -0.503, 1.047);
  snout.rotation.z = -0.393;
  tube(snout, "#a6c8ed", 0, 0, 0, 0.145, 0.083, 0.165);
  for (const s of signs) ball(snout, "#5275a3", s * 0.055, 0.044, 0.016, 0.038, 0.013, 0.041);
  for (let i = 0; i < 3; i++) ball(head, "#628cb3", i * 0.092 - 0.093, 0.696, 0.024, 0.067, 0.143, 0.056).rotation.z = 0.804 - i * 0.34;
}

export function puppy(parent: THREE.Group, kit: Miniatures) {
  const { group, bend, ball, shade, tube } = kit;
  const fur = "#e98b43";
  shade(parent, 0.185, 0.02, 1.951, 1.542, 0.67);
  const head = group(parent, 0, 0.889, 0.157);
  head.rotation.z = -0.118;
  ball(parent, fur, 0, 0.355, 0, 0.423, 0.473, 0.387);
  ball(parent, milk, 0, 0.341, 0.197, 0.289, 0.361, 0.211);
  bend(parent, fur, [[0.264, 0.214, -0.086], [0.568, 0.282, 0], [0.691, 0.484, -0.151],
    [0.58, 0.587, -0.116], [0.513, 0.552, -0.109]], 0.091);
  tube(parent, "#158899", 0, 0.604, 0.104, 0.379, 0.095);
  ball(parent, "#ffd25d", 0, 0.519, 0.414, 0.064, 0.084, 0.039);
  ball(head, fur, 0, 0, 0, 0.513, 0.458, 0.413);
  ball(head, milk, 0, -0.176, 0.194, 0.487, 0.242, 0.268);
  for (const s of signs) {
    const ear = group(head, 0.323 * s, 0.349, 0);
    ear.rotation.z = -0.335 * s;
    tube(ear, fur, 0, 0, 0, 0.202, 0.431, 0.039, 7);
    tube(ear, "#ffa389", 0, 0.012, 0.057, 0.153, 0.297, 0.021, 7);
    eye(head, kit, s * 0.217, 0.014, 0.382, 0.055);
    ball(head, milk, s * 0.236, 0.121, 0.361, 0.059, 0.029, 0.031);
    ball(head, milk, s * 0.091, -0.149, 0.418, 0.127, 0.081, 0.091);
    ball(parent, fur, s * 0.234, 0.219, 0.212, 0.112, 0.237, 0.127);
    ball(parent, milk, s * 0.229, 0.077, 0.302, 0.123, 0.084, 0.159);
  }
  ball(head, ink, 0, -0.212, 0.424, 0.134, 0.108, 0.043);
  ball(head, "#ff7286", 0, -0.26, 0.461, 0.081, 0.099, 0.019);
  ball(head, ink, 0, -0.092, 0.513, 0.091, 0.057, 0.039);
}
