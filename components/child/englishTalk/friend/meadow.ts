import * as THREE from "three";
import type { SceneTheme } from "@/lib/englishTalk/sceneThemes";
import { paintTexture, type Miniatures } from "./diorama";

const leaves = ["#40997a", "#69bd79", "#a5d866", "#80cc80", "#bfdf75"];
const blossom = ["#d6789c", "#f68eaf", "#ffc4cf", "#ffa9bf", "#ffd8de"];

/** 奥の森と小道は、どの端末でも同じ位置に見えるようワールド座標に描く。 */
function trail(location: string, theme: SceneTheme) {
  const shop = location === "shop";
  const lawn = "#" + theme.groundColor.toString(16);
  const paving = "#" + theme.pathColor.toString(16);
  return paintTexture(1536, 1024, (c) => {
    const grass = c.createLinearGradient(0, 0, 0, 930);
    grass.addColorStop(0, "#76af77");
    grass.addColorStop(0.38, lawn);
    grass.addColorStop(0.86, "#bfdc77");
    c.fillStyle = grass;
    c.fillRect(0, 0, 1536, 1024);
    c.lineCap = "round";
    for (let i = 0; i < 2500; i++) {
      c.fillStyle = i % 2 ? "#ffe99755" : "#50761524";
      c.beginPath();
      c.ellipse((i * 537.41) % 1536, (i * 139.15) % 1024, 2.5 + i % 7, 1.7 + i % 3, i * 0.5, 0, Math.PI * 2);
      c.fill();
    }
    for (const outline of [true, false]) {
      c.beginPath();
      c.moveTo(486, 0);
      c.bezierCurveTo(1574, 104, 643, 354, 548, 473);
      c.bezierCurveTo(441, 592, 836, 703, 1187, 761);
      c.strokeStyle = outline ? "#d7bd7f" : paving;
      c.lineWidth = (shop ? 284 : 206) + (outline ? 11 : 0);
      c.stroke();
      c.beginPath();
      c.ellipse(691, 679, shop ? 543 : 379, 236, -0.073, 0, Math.PI * 2);
      c.fillStyle = outline ? "#dfbf7c" : paving;
      c.fill();
    }
    for (let i = 0; i < 423; i++) {
      const a = 2.4 * i, r = Math.sqrt(i / 425);
      c.fillStyle = i % 2 ? "#bf88432c" : "#fff9d9a5";
      c.beginPath();
      c.ellipse(691 + r * 373 * Math.cos(a), 671 + r * 210 * Math.sin(a),
        2.5 + 3.3 * (i % 4), 1.9 + i % 3, a, 0, Math.PI * 2);
      c.fill();
    }
  });
}

function trees(g: THREE.Group, kit: Miniatures, pink: boolean, n: number) {
  const { tube, ball, bend, shade } = kit;
  const palette = pink ? blossom : leaves;
  shade(g, 0.29, 0.13, 3.26, 1.65, 0.7);
  tube(g, "#895746", 0, 0.72, 0, 0.185, 1.482, 0.102);
  for (const s of [-1, 1]) {
    bend(g, "#945c45", [[0, 0.64, 0], [s * 0.12, 1.029, 0], [s * 0.42, 1.367, 0.091], [s * 0.558, 1.76, 0.107]], 0.076, 8);
    bend(g, "#965e48", [[0, 0.257, 0], [s * 0.124, 0.082, 0.016], [s * 0.311, 0.017, 0.162]], 0.073, 6);
  }
  ball(g, palette[0], 0, 1.819, -0.117, 1.057, 0.748, 0.97);
  for (let i = 0; i < 21; i++) {
    const a = i * 2.4 + n;
    const h = i / 20;
    const r = Math.sin(h * 1.8 + 1.236) * 0.68;
    const size = 0.456 + 0.087 * Math.sin(i * 4.85 + n);
    const y = 1.54 + h * 1.007 + 0.102 * Math.sin(i * 2.88);
    const color = palette[Math.min(4, 1 + (i % 2) + Math.floor(h * 2.4))];
    const x = r * Math.cos(a), z = r * Math.sin(a);
    ball(g, color, x, y, z, size * 1.117, size, size);
    if (i % 3 !== 0) ball(g, color, x - 0.204, y + 0.114, z + 0.186, size * 0.75, size * 0.742, size * 0.81);
  }
  for (let i = 0; i < 33; i++) {
    const a = i * 2.40;
    const x = Math.cos(a) * 0.958;
    const y = 1.928 + Math.sin(i * 7.51) * 0.455;
    const z = Math.sqrt(1.182 - x * x) - 0.098 + Math.sin(i) * 0.145;
    const tint = palette[(i % 3) + 2];
    const size = pink ? 0.079 : 0.068;
    const petal = ball(g, tint, x, y, z, size, size * 1.76, size * 0.614);
    petal.rotation.z = Math.cos(a) * 1.272;
    if (i % 2) ball(g, tint, x + 0.15, y + 0.013, z + 0.067, size, size * 1.51, size * 0.52)
      .rotation.z = Math.cos(a + 1.37) * 1.27;
  }
  if (pink) {
    for (let i = 0; i < 22; i++) {
      const x = Math.sin(i * 3.87 + 2) * 0.917;
      const y = 1.75 + Math.sin(5 * i) * 0.398;
      ball(g, "#ffe3df", x, y, Math.sqrt(1.152 - x * x) - 0.037, 0.04, 0.038, 0.032);
    }
  }
}

function garden(g: THREE.Group, kit: Miniatures, pink: boolean) {
  const { ball } = kit;
  for (let i = 0; i < 11; i++) {
    const r = 0.143 + 0.096 * Math.sin(i * 0.645) ** 2;
    const x = (i - 5) * 0.132;
    const z = Math.sin(2.48 * i) * 0.159;
    ball(g, leaves[1 + i % 3], x, 0.067, z, r * 1.26, r, r);
    if (i % 2 === 0) {
      const tint = pink ? ["#fff7eb", "#ff7297", "#ffe76a"][i % 3] : ["#ffefe5", "#ffbe46", "#ff864a"][i % 3];
      const y = r + 0.079;
      for (let j = 0; j < 5; j++) {
        const a = j * Math.PI * 0.4;
        ball(g, tint, x + 0.061 * Math.sin(a), y + 0.061 * Math.cos(a), z + 0.139, 0.048, 0.049, 0.038);
      }
      ball(g, "#ffad35", x, y, z + 0.166, 0.043, 0.043, 0.043);
    }
  }
}

function clouds(g: THREE.Group, kit: Miniatures) {
  const { ball, group } = kit;
  for (const [x, y, s] of [[-5.07, 3.94, 1.19], [-1.54, 3.13, 0.62], [2.34, 4.135, 1], [5.39, 2.604, 0.87]]) {
    const cloud = group(g, x, y, -6.01, s);
    for (let i = -2; i <= 2; i++) {
      const r = 0.568 - Math.abs(i) * 0.146;
      ball(cloud, "#fffaf6", i * 0.402, r * 0.58, -Math.abs(i) * 0.102, r * 1.36, r * 0.861, r * 0.904);
    }
  }
}

export function meadow(parent: THREE.Group, kit: Miniatures, location: string, theme: SceneTheme) {
  const { group, ball } = kit;
  const ground = kit.create(parent, new THREE.PlaneGeometry(18, 12),
    new THREE.MeshLambertMaterial({ map: trail(location, theme) }), 0, 0, -1.62);
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;
  const pink = location === "greeting";
  clouds(parent, kit);
  for (let i = -3; i <= 3; i++) {
    ball(parent, ["#6cb689", "#66c2a3", "#a2ce76"][(i + 3) % 3], i * 3.214, -0.426, -7.26 + (i % 2),
      3.859, 1.98 + Math.cos(7.61 * i) * 0.665, 1.795);
  }
  for (let j = 0; j < 20; j++) {
    const x = -7 + 0.731 * j;
    const height = 0.852 + 0.36 * Math.sin(j * 2.723);
    ball(parent, leaves[j % 4], x, 0.018, -4.197 + 0.267 * Math.sin(j * 1.624), 0.703, height, 0.704);
    if (j % 4 === 1) {
      kit.tube(parent, "#966e4f", x, 0.812, -5.02, 0.106, 1.61);
      ball(parent, leaves[j % 3], x, 1.461, -5.02, 0.552, 0.879, 0.569);
    }
  }
  for (const s of [-1, 1]) {
    trees(group(parent, s * 3.545, 0, -1.378, s === 1 ? 1.116 : 1.248), kit, pink, s);
    if (pink) trees(group(parent, s * 2.235, 0, -3.405, 0.85), kit, true, s * 5);
    garden(group(parent, s * 3.698, 0, -0.341, 1.12), kit, pink);
    garden(group(parent, s * 2.817, 0, 0.861, 1.087), kit, pink);
    for (let j = 0; j < 4; j++) {
      const x = s * (1.944 + j * 0.192), z = 0.69 + 0.143 * Math.sin(j * 3.864);
      ball(parent, leaves[j % 3], x, 0.062, z, 0.044, 0.093, 0.042).rotation.z = 0.61;
      ball(parent, leaves[j % 3 + 1], x + 0.056, 0.055, z, 0.034, 0.105, 0.033).rotation.z = -0.387;
    }
  }
}

export function fence(g: THREE.Group, kit: Miniatures, wood: boolean) {
  const { box, tube } = kit;
  for (let i = -11; i <= 11; i++) {
    const x = i * (wood ? 0.713 : 0.453);
    if (wood) {
      tube(g, "#ad704b", x, 0.333, 0, 0.084, 0.663);
      tube(g, "#f3c888", x, 0.636, 0, 0.089, 0.069);
      if (i < 11) kit.bend(g, "#d99853", [[x, 0.522, 0], [x + 0.352, 0.414, 0], [x + 0.713, 0.522, 0]], 0.031, 6);
    } else {
      box(g, "#fff8df", x, 0.309, 0, 0.171, 0.643 + 0.082 * Math.cos(i), 0.096, 0.045);
    }
  }
  if (!wood) for (const y of [0.162, 0.461]) box(g, "#ffe1b9", 0, y, -0.066, 10.3, 0.093, 0.112);
}

export function playground(g: THREE.Group, kit: Miniatures) {
  const { group, box, tube, bend, shade } = kit;
  const slide = group(g, 1.149, 0, -2.037, 0.968);
  slide.rotation.y = -0.314;
  shade(slide, 0.382, 0.289, 3.79, 2.664);
  for (const s of [-1, 1]) {
    const rail = box(slide, "#379e92", 0.784, 0.512, 0.276 * s, 1.29, 0.107, 0.083);
    rail.rotation.z = -0.891;
    for (const z of [-0.352, 0.352]) tube(slide, "#1aafa2", s * 0.385, 0.969, z, 0.061, 1.938);
    bend(slide, "#fd774e", [[-0.362, 1.154, s * 0.326], [-0.574, 1.112, s * 0.326],
      [-1.581, 0.246, s * 0.326], [-1.952, 0.162, s * 0.326]], 0.095, 13);
  }
  box(slide, "#ffe067", -1.064, 0.561, 0, 1.665, 0.079, 0.628).rotation.z = 0.711;
  box(slide, "#ffe067", -1.783, 0.071, 0, 0.48, 0.092, 0.628);
  box(slide, "#e6853e", 0, 1.022, 0, 0.971, 0.144, 0.853);
  const roof = tube(slide, "#ff7255", 0, 2.19, 0, 0.947, 0.576, 0.092, 4);
  roof.rotation.y = Math.PI / 4;
  kit.ball(slide, "#ffd637", 0, 2.489, 0, 0.103, 0.116, 0.103);
  for (let i = 0; i < 5; i++) box(slide, "#f9cf57", 1.112 - 0.156 * i, 0.117 + 0.193 * i, 0, 0.243, 0.096, 0.679);
}

export function bench(g: THREE.Group, kit: Miniatures) {
  const { box, tube, shade } = kit;
  shade(g, 0.239, 0, 2.576, 1.48);
  for (const x of [-0.647, 0.647]) {
    tube(g, "#588975", x, 0.437, -0.159, 0.042, 0.832);
    tube(g, "#588975", x, 0.235, 0.189, 0.042, 0.432);
  }
  for (const y of [0.614, 0.815]) box(g, "#d78642", 0, y, -0.092, 1.77, 0.174, 0.077);
  for (const z of [0.219, -0.018]) box(g, "#efb464", 0, 0.428, z, 1.77, 0.089, 0.225);
}
