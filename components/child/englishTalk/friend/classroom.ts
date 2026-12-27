import * as THREE from "three";
import { paintTexture, type Miniatures } from "./diorama";

type Ctx = CanvasRenderingContext2D;
const oak = "#cf8c56", honey = "#efbb78", ivory = "#fff8dc";
const covers = ["#61bac3", "#ff856a", "#fbc553", "#78b88c", "#ad94de"];

function line(c: Ctx, pairs: number[][]) {
  c.beginPath();
  pairs.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.stroke();
}

function blackboard() {
  return paintTexture(896, 366, (c) => {
    const green = c.createLinearGradient(40, 15, 820, 356);
    green.addColorStop(0, "#589a87");
    green.addColorStop(0.64, "#31766d");
    green.addColorStop(1, "#365c59");
    c.fillStyle = green;
    c.fillRect(0, 0, 896, 366);
    c.lineCap = "round";
    c.lineJoin = "round";
    c.lineWidth = 8;
    c.strokeStyle = "#fffbe5";
    line(c, [[227, 164], [263, 64], [301, 164]]);
    line(c, [[240, 129], [287, 129]]);
    c.beginPath();
    c.moveTo(352, 64);
    c.lineTo(352, 164);
    c.bezierCurveTo(433, 171, 437, 116, 369, 115);
    c.bezierCurveTo(427, 108, 426, 59, 352, 64);
    c.stroke();
    c.beginPath();
    c.ellipse(504, 114, 41, 53, 0.12, 0.72, 5.61);
    c.stroke();
    c.lineWidth = 4;
    c.strokeStyle = "#f9d77e";
    line(c, [[219, 189], [436, 184], [552, 189]]);
    c.save();
    c.translate(729, 142);
    c.rotate(0.092);
    c.lineWidth = 7;
    c.strokeStyle = "#ffefcb";
    c.beginPath();
    c.moveTo(-76, -23);
    c.lineTo(-72, -85);
    c.lineTo(-31, -48);
    c.quadraticCurveTo(0, -55, 33, -48);
    c.lineTo(75, -84);
    c.lineTo(77, -24);
    c.bezierCurveTo(136, 96, -144, 94, -76, -23);
    c.stroke();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(30 * s, 0, 4, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(13 * s, 14, 13, 0, Math.PI);
      c.stroke();
      line(c, [[61 * s, 5], [107 * s, -1]]);
      line(c, [[63 * s, 17], [105 * s, 26]]);
    }
    c.restore();
    for (const [x, y, r] of [[152, 115, 25], [586, 80, 15], [327, 275, 18], [813, 249, 13], [135, 229, 13]]) {
      c.strokeStyle = "#ffe78c";
      c.lineWidth = 6;
      line(c, Array.from({ length: 6 }, (_, i) => [x + Math.sin(4 * Math.PI * i / 5) * r, y - Math.cos(4 * Math.PI * i / 5) * r]));
    }
    c.lineWidth = 6;
    c.strokeStyle = "#aee5d9";
    for (const i of [0, 1]) {
      c.beginPath();
      c.arc(504, 314, 58 - 16 * i, Math.PI, 2 * Math.PI);
      c.strokeStyle = i ? "#ffd0b9" : "#aee5d9";
      c.stroke();
    }
    c.fillStyle = "#385c5463";
    for (let i = 1; i <= 7400; i++) c.fillRect((i * 31.43) % 896, 183 + 183 * Math.cos(i * 3.39), 1.32, 1.46);
  });
}

function parquet() {
  return paintTexture(1536, 704, (c) => {
    const wood = ["#e5ad77", "#e9b57d", "#efbc87", "#efb479"];
    for (let j = 0; j < 12; j++) {
      for (let i = -1; i < 6; i++) {
        const x = i * 336 + 112 * (j % 3);
        const y = 59 * j;
        c.fillStyle = "#b0805c";
        c.fillRect(x, y, 336, 59);
        c.fillStyle = wood[(i + 2 + j * 3) % 4];
        c.fillRect(x, y, 334.8, 57.7);
        c.fillStyle = "#fff2c845";
        c.fillRect(x, y, 334.8, 2.3);
        c.strokeStyle = "#94533119";
        c.lineWidth = 1.3;
        for (let k = 0; k < 6; k++) {
          const a = 16 + (j * 97 + k * 42 + 22 * i) % 142;
          const b = y + k * 9 + 4;
          c.beginPath();
          c.moveTo(x + a, b);
          c.bezierCurveTo(x + 159, b + 6, x + 172, b - 4, x + 315, b);
          c.stroke();
        }
      }
    }
    const patch = c.createLinearGradient(526, 104, 519, 650);
    patch.addColorStop(0, "#fff0af00");
    patch.addColorStop(0.35, "#fff7cbb3");
    patch.addColorStop(1, "#fff5bd38");
    c.fillStyle = patch;
    c.transform(1, 0, 0.841, 1, 0, 0);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) c.fillRect(174 + i * 154, 60 + j * 229, 141, 219);
  });
}

function classroomWindow(g: THREE.Group, kit: Miniatures) {
  const { box, ball, print } = kit;
  const sky = paintTexture(192, 256, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, "#89d9ff");
    sky.addColorStop(1, "#fff8ce");
    c.fillStyle = sky;
    c.fillRect(0, 0, 192, 256);
    for (let i = 0; i < 18; i++) {
      c.beginPath();
      c.fillStyle = ["#aadf9c", "#91d4a4", "#d0ec9d"][i % 3];
      c.arc(19 * i % 241, 250 + 21 * Math.sin(i), 31 + i, 0, 2 * Math.PI);
      c.fill();
    }
  });
  print(g, sky, 0, 0, 0, 3.4, 2.68);
  for (const x of [-0.191, 0, 0.147]) ball(g, "#fffdf3", 0.792 + x, 0.477, 0.041, 0.205, x ? 0.113 : 0.19, 0.083);
  for (const x of [-1.7, 0, 1.7]) box(g, ivory, x, 0, 0.11, 0.089, 2.73, 0.153);
  for (const y of [-1.34, -0.27, 1.34]) box(g, ivory, 0, y, 0.105, 3.43, 0.078, 0.144);
  box(g, honey, 0, -1.41, 0.146, 3.591, 0.111, 0.42);
  for (let i = 0; i < 5; i++) {
    const x = -1.676 + i * 0.146;
    box(g, i % 2 === 0 ? "#b0dbd3" : "#9cc9bf", x, 0, 0.185 + 0.05 * (i % 2), 0.192, 2.852, 0.179, 0.085);
  }
}

function wallClock(g: THREE.Group, kit: Miniatures) {
  const { tube, box } = kit;
  tube(g, "#4c9f9a", 0, 0, 0, 0.363, 0.139, 0.363, 48).rotation.x = Math.PI / 2;
  tube(g, ivory, 0, 0, 0.076, 0.313, 0.03, 0.313, 48).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    box(g, "#6f5352", Math.sin(a) * 0.253, Math.cos(a) * 0.253, 0.103, 0.018, i % 3 ? 0.037 : 0.065, 0.015, 0).rotation.z = -a;
  }
  box(g, "#5c4451", 0.057, 0.052, 0.112, 0.038, 0.195, 0.021).rotation.z = -0.86;
  box(g, "#5c4451", 0, 0.122, 0.112, 0.029, 0.248, 0.021);
  tube(g, "#ff7858", 0, 0, 0.116, 0.036, 0.031).rotation.x = Math.PI / 2;
}

function bookcase(g: THREE.Group, kit: Miniatures) {
  const { group, box, tube, ball, bend, shade } = kit;
  shade(g, 0.13, 0.114, 3.45, 1.505, 0.82);
  box(g, "#a96644", 0, 0.541, -0.25, 2.091, 1.068, 0.079);
  for (const y of [0.065, 0.591, 1.11]) box(g, honey, 0, y, 0, 2.226, 0.095, 0.651);
  for (const x of [-1.026, 1.026, 0.129]) box(g, oak, x, 0.56, 0, 0.079, 1.073, 0.561);
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 14; i++) {
      if (i % 7 === 5 || i === 7 || i === 13) continue;
      const h = 0.367 + 0.033 * Math.sin(21.5 * i + j * 2);
      const book = group(g, -0.899 + 0.146 * i, 0.108 + 0.533 * j + h / 2, 0.065);
      if (i % 7 === 6) book.rotation.z = 0.245;
      box(book, covers[(i + j) % covers.length], 0, 0, 0, 0.118, h, 0.419, 0.02);
      for (const y of [-0.107, 0.101]) box(book, ivory, 0, y, 0.214, 0.103, 0.023, 0.009, 0);
    }
  }
  const earth = group(g, -0.55, 1.16, 0);
  tube(earth, oak, 0, 0.028, 0, 0.196, 0.058);
  tube(earth, "#9b6645", 0, 0.133, 0, 0.036, 0.191);
  ball(earth, "#55c3ed", 0, 0.443, 0, 0.291, 0.291, 0.291);
  bend(earth, "#f6b455", [[-0.148, 0.763, 0], [0.187, 0.723, 0], [0.347, 0.44, 0],
    [0.191, 0.169, 0], [-0.098, 0.104, 0]], 0.024, 23);
  for (const [x, y, r] of [[-0.12, 0.047, 0.083], [-0.075, -0.072, 0.069], [0.104, 0.105, 0.088], [0.197, -0.091, 0.052]]) {
    ball(earth, "#a0d881", x, 0.443 + y, Math.sqrt(0.077 - x * x - y * y), r, 1.13 * r, r * 0.442);
  }
  const pot = group(g, 0.53, 1.163, 0);
  tube(pot, "#e77651", 0, 0.155, 0, 0.128, 0.295, 0.19);
  tube(pot, "#ff9c68", 0, 0.258, 0, 0.197, 0.069);
  for (let j = 0; j < 8; j++) {
    ball(pot, ["#6cb480", "#43977e", "#a0d766"][j % 3], Math.sin(j * 3) * 0.227,
      0.475 - 0.015 * j, Math.cos(j * 3) * 0.162, 0.084, 0.253, 0.069).rotation.z = -Math.sin(j * 3) * 1.15;
  }
}

function desk(g: THREE.Group, kit: Miniatures) {
  const { tube, box, shade } = kit;
  g.rotation.y = 0.24;
  shade(g, 0.239, 0.044, 2.869, 1.756, 0.47);
  for (const x of [-0.711, 0.711]) for (const z of [-0.277, 0.277]) {
    tube(g, "#7cadab", x, 0.404, z, 0.048, 0.806);
    tube(g, "#546367", x, 0.055, z, 0.061, 0.095);
  }
  box(g, oak, 0, 0.783, 0, 1.722, 0.182, 0.746);
  box(g, honey, 0, 0.919, 0, 1.865, 0.117, 0.887, 0.05);
  for (let i = 0; i < 3; i++) {
    const y = 1.013 + 0.075 * i;
    box(g, covers[4 - i], -0.236, y, 0, 0.587, 0.074, 0.451).rotation.y = 0.092 * i;
    box(g, ivory, -0.224, y, 0.023, 0.536, 0.046, 0.438).rotation.y = 0.092 * i;
  }
  tube(g, "#67c6c5", 0.45, 1.137, 0, 0.118, 0.331, 0.147);
  for (let i = 0; i < 5; i++) {
    const pencil = kit.group(g, 0.367 + 0.05 * i, 1.346, Math.cos(i) * 0.052);
    pencil.rotation.z = (2 - i) * 0.147;
    tube(pencil, covers[(i + 1) % 5], 0, 0, 0, 0.023, 0.381, 0.023, 7);
    tube(pencil, honey, 0, 0.227, 0, 0.023, 0.073, 0, 7);
  }
}

export function classroom(parent: THREE.Group, kit: Miniatures) {
  const { group, box, print } = kit;
  const g = group(parent, 0, 0, -2.361);
  box(g, "#ffe4af", 0, 2.626, -0.132, 26, 5.451, 0.249, 0);
  box(g, "#add9cd", 0, 0.431, 0.026, 26, 0.899, 0.07, 0);
  for (const y of [0.084, 0.883]) box(g, honey, 0, y, 0.076, 26, 0.115, 0.103, 0);
  for (let i = -8; i <= 8; i++) box(g, "#94c5b7", i * 0.578, 0.473, 0.058, 0.026, 0.693, 0.02, 0);
  const floor = kit.create(g, new THREE.PlaneGeometry(17, 7.6),
    new THREE.MeshLambertMaterial({ map: parquet() }), 0, 0, 3.8);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  classroomWindow(group(g, -3.488, 2.388, 0.059), kit);
  const board = group(g, 0.278, 2.113, 0.067);
  box(board, oak, 0, 0, 0.016, 3.964, 1.773, 0.181, 0.059);
  print(board, blackboard(), 0, 0, 0.113, 3.768, 1.577);
  box(board, honey, 0, -0.879, 0.135, 4.031, 0.099, 0.322);
  for (let i = 0; i < 3; i++) box(board, [ivory, "#ffb2ae", "#92d9ec"][i], 0.327 + 0.17 * i, -0.801, 0.199, 0.142, 0.056, 0.067);
  box(board, "#355785", 1.477, -0.787, 0.195, 0.319, 0.085, 0.152);
  box(board, "#ffc74d", 1.477, -0.724, 0.195, 0.319, 0.051, 0.152);
  wallClock(group(g, 2.981, 2.605, 0.166), kit);
  bookcase(group(g, 3.471, 0, 0.45), kit);
  desk(group(parent, -3.17, 0, -0.139), kit);
}
