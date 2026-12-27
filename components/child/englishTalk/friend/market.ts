import type * as THREE from "three";
import type { Miniatures } from "./diorama";

const cream = "#fff4cf", wood = "#995447", pine = "#edb176";

function apple(g: THREE.Group, kit: Miniatures, orange: boolean) {
  const { ball, tube } = kit;
  if (orange) {
    ball(g, "#ff9832", 0, 0, 0, 0.147, 0.144, 0.147);
  } else {
    for (const s of [-1, 1]) ball(g, "#e94249", s * 0.052, 0, 0, 0.114, 0.147, 0.143).rotation.z = -s * 0.256;
    ball(g, "#ff9782", -0.074, 0.073, 0.123, 0.033, 0.042, 0.017).rotation.z = -0.34;
  }
  tube(g, "#8b4c37", 0, 0.147, 0, 0.014, 0.109).rotation.z = 0.074;
  ball(g, "#69a53a", 0.058, 0.185, 0, 0.073, 0.043, 0.026).rotation.z = 0.49;
}

function cafeStand(stall: THREE.Group, kit: Miniatures) {
  const { group, box, tube, bend, ball } = kit;
  for (let i = 0; i < 4; i++) {
    const cup = group(stall, 0.342 * i - 1.226, 1.209, 0.21);
    const fruit = ["#ffbf49", "#ff9596", "#8ec95b", "#5bbbe9"][i];
    tube(cup, fruit, 0, 0.005, 0, 0.105, 0.333, 0.146);
    tube(cup, cream, 0, 0.152, 0, 0.157, 0.046);
    tube(cup, "#fffaf0", 0, 0.193, 0, 0.135, 0.047, 0.103);
    tube(cup, "#e94756", 0.036, 0.281, 0, 0.014, 0.152).rotation.z = -0.196;
    ball(cup, cream, 0, 0.033, 0.129, 0.052, 0.052, 0.018);
  }
  const caseFrame = group(stall, 0.68, 1.106, 0.014);
  for (const y of [0.021, 0.392]) {
    box(caseFrame, cream, 0, y, 0, 1.355, 0.092, 0.582);
    for (let i = 0; i < 4; i++) {
      const cake = group(caseFrame, -0.46 + 0.302 * i, y + 0.117, 0.022);
      tube(cake, i % 2 ? "#dbcaff" : "#f99396", 0, 0, 0, 0.092, 0.152, 0.124);
      ball(cake, i % 2 ? "#ffdab1" : cream, 0, 0.084, 0, 0.125, 0.09, 0.122);
      ball(cake, "#d53d4d", 0, 0.167, 0, 0.039, 0.042, 0.039);
    }
  }
  for (const s of [-1, 1]) tube(caseFrame, pine, s * 0.625, 0.203, -0.076, 0.029, 0.351);
  const mug = group(stall, 0, 2.645, 0.806);
  tube(mug, cream, 0, 0, 0, 0.118, 0.236, 0.166);
  tube(mug, wood, 0, 0.121, 0, 0.143, 0.012);
  bend(mug, cream, [[0.139, 0.076, 0], [0.251, 0.083, 0], [0.247, -0.029, 0], [0.112, -0.062, 0]], 0.031);
  for (const s of [-1, 1]) bend(mug, cream, [[s * 0.049, 0.179, 0], [s * 0.049 - 0.019, 0.23, 0], [s * 0.049, 0.289, 0]], 0.012);
}

function fruitStand(stall: THREE.Group, kit: Miniatures) {
  const { group, box, ball, bend } = kit;
  for (let i = -1; i <= 1; i++) {
    const bin = group(stall, i * 0.974, 1.169, 0.105);
    box(bin, wood, 0, -0.113, 0.016, 0.935, 0.082, 0.554);
    box(bin, "#ec995e", 0, -0.037, 0.284, 0.944, 0.173, 0.051);
    for (const side of [-1, 1]) box(bin, pine, 0.41 * side, 0.009, 0, 0.088, 0.239, 0.55);
    if (i === 0) {
      for (const j of [-1, 0, 1]) {
        bend(bin, "#ffe05b", [[-0.256, 0.177, j * 0.135], [-0.091, 0.06, j * 0.135],
          [0.173, 0.095, j * 0.135], [0.246, 0.204, j * 0.135]], 0.069);
        ball(bin, wood, 0.25, 0.214, j * 0.135, 0.058, 0.04, 0.064);
      }
    } else {
      for (const j of [-1, 0, 1]) {
        const piece = group(bin, j * 0.256, j ? 0.081 : 0.171, j ? 0.065 : -0.109);
        piece.rotation.z = j * 0.248;
        apple(piece, kit, i === 1);
      }
    }
  }
  apple(group(stall, 0, 2.65, 0.811, 1.31), kit, false);
}

export function market(g: THREE.Group, kit: Miniatures, cafe: boolean) {
  const { group, box, ball, tube, shade } = kit;
  const color = cafe ? "#15a999" : "#f75f69";
  const stall = group(g, 0.937, 0, -1.662, 1.02);
  stall.scale.y = 0.875;
  shade(stall, 0.34, -0.002, 5.356, 2.774, 0.693);
  for (const s of [-1, 1]) {
    box(stall, wood, s * 1.504, 1.336, 0.014, 0.118, 2.63, 0.131);
    tube(stall, cream, s * 1.507, 1.118, 0.019, 0.094, 0.139);
    tube(stall, cream, s * 1.507, 2.235, 0.019, 0.097, 0.145);
  }
  box(stall, "#edaa75", 0, 0.464, 0, 3.047, 0.856, 0.72);
  for (let i = -6; i <= 6; i++) box(stall, i % 2 === 0 ? "#f8be7e" : "#efac71",
    i * 0.232, 0.546, 0.366, 0.229, 0.775, 0.067, 0.014);
  box(stall, wood, 0, 0.148, 0, 3.064, 0.169, 0.844);
  box(stall, pine, 0, 0.881, 0, 3.352, 0.142, 0.996);
  box(stall, cream, 0, 0.981, 0, 3.395, 0.131, 1.017);
  for (let i = -4; i <= 4; i++) {
    const cloth = i % 2 ? cream : color;
    const x = i * 0.402;
    const canopy = box(stall, cloth, x, 2.623, -0.006, 0.414, 0.138, 1.426);
    canopy.rotation.x = 0.325;
    box(stall, cloth, x, 2.328, 0.621, 0.409, 0.205, 0.146, 0.023);
    ball(stall, cloth, x, 2.239, 0.626, 0.207, 0.152, 0.073);
    if (i % 2 === 0) {
      tube(stall, wood, x, 2.175, -0.076, 0.013, 0.402);
      ball(stall, "#ffe590", x, 1.981, -0.076, 0.067, 0.085, 0.067);
    }
  }
  tube(stall, wood, 0, 2.701, 0.667, 0.391, 0.106, 0.391, 36).rotation.x = Math.PI / 2;
  tube(stall, cafe ? "#186b62" : cream, 0, 2.701, 0.721, 0.346, 0.043, 0.346, 36).rotation.x = Math.PI / 2;
  if (cafe) cafeStand(stall, kit);
  else fruitStand(stall, kit);
}
