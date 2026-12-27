import type * as THREE from "three";
import type { FriendId } from "@/lib/englishTalk/sceneThemes";
import { PERSONAS } from "./face";
import type { FriendPose } from "./motion";
import { rings, type Point, type ToyShapes } from "./shapes";
import { hairTone, metal, type Paint } from "./surface";

const sides = [-1, 1] as const;
type Locks = ReturnType<typeof brush>;

function brush(root: THREE.Group, kit: ToyShapes, id: FriendId) {
  const { hair, strand } = PERSONAS[id];
  const base = hairTone(hair);
  const highlight = hairTone(strand);
  const mid = hairTone({ fuwari: "#dac6d6", hinata: "#573334", mia: "#512d27", riku: "#3e282c" }[id]);
  function lock(points: Point[], width: number, depth: number, color = base, tips = 0.78) {
    return kit.tuft(root, color, points, width, depth, tips);
  }
  function thread(points: Point[], r = 0.012, color = highlight) {
    return kit.cord(root, color, points, r, true, 14);
  }
  return { base, mid, highlight, lock, thread };
}

/** おでこ、耳のうしろ、えりあしを通る一枚の面。横を向いても頬を覆わない。 */
function crownHair(group: THREE.Group, kit: ToyShapes, id: FriendId, paint: Paint) {
  const bobbed = id === "hinata" || id === "fuwari";
  const gathered = id === "mia";
  const smooth = (v: number) => {
    const n = Math.max(0, Math.min(1, v));
    return n * n * (3 - 2 * n);
  };
  const geometry = rings(32, 104, (a, row) => {
    const c = Math.cos(a);
    const side = Math.sin(a);
    const front = smooth((c + (bobbed ? -0.2 : 0.21)) / (bobbed ? 0.56 : 0.88));
    const hairline = gathered ? 0.476 - 0.09 * Math.exp(-side * side * 26) :
      bobbed ? 0.462 : 0.386 + 0.065 * Math.sin(a * 7 + 1.2);
    const nape = bobbed ? -0.748 : -0.566;
    const ears = bobbed ? 0 : 0.27 * Math.exp(-18 * (c + 0.083) ** 2);
    const edge = nape + (hairline - nape) * front + ears;
    const start = Math.asin((edge - 0.055) / 0.943);
    const u = Math.max(0, row - 2) / 30;
    const latitude = start + u * (Math.PI / 2 - start);
    const y = Math.sin(latitude) * 0.943 + 0.055;
    const arc = Math.cos(latitude);
    const drape = bobbed ? smooth((0.28 - y) / 0.84) * (1 - front) : 0;
    const ripple = bobbed ? Math.cos(16 * a - 1.1 * latitude + 0.4 * Math.sin(6 * a)) :
      gathered ? Math.cos(28 * latitude - 6.8 * c + 1.36 * Math.sin(6 * a)) :
        Math.cos(a * 14 + 3.2 * latitude) * Math.sin(9 * latitude - 2.7 * a);
    const hem = smooth(1 - u * 5.8);
    const tuck = [0.49, 0.84, 0.954, 0.99, 1][Math.min(row, 4)]
      * (1 - (bobbed ? 0.033 : 0.15) * hem * (1 - front));
    const ridge = 1 + (bobbed ? 0.029 : 0.021) * ripple * arc;
    const r = (arc + (0.966 - arc) * drape * 0.96) * tuck * ridge;
    const x = r * side * (bobbed ? 0.973 : 0.92);
    const z = r * c * (bobbed ? 0.954 : 0.937) - 0.073 - front * (bobbed ? 0.085 : 0.051) * (1 - u);
    const end = drape * (0.021 * Math.cos(16 * a + 0.65) + 0.015 * Math.sin(3 * a + 0.3));
    return [x, y + end + (row === 0 ? 0.123 : (row < 2 ? 0.016 : 0)), z,
      (0.873 + 0.127 * smooth(u * 4.2)) * (0.976 + 0.041 * ripple * arc)];
  });
  kit.part(group, geometry, paint);
}

function ringlets(puff: THREE.Group, kit: ToyShapes, colors: Locks, side: number) {
  const shape = rings(24, 40, (a, _, t) => {
    const h = t * Math.PI;
    const s = Math.sin(h);
    const roll = a + 0.38 * Math.sin(3 * h);
    const ribs = Math.sin(7 * roll) * s + 0.68 * Math.sin(10 * roll + 1.7) * s;
    const r = 1 + 0.068 * ribs + 0.075 * Math.sin(8 * h + a * 4) * s;
    return [r * 0.423 * Math.sin(a) * s, -0.418 * Math.cos(h) * r,
      r * 0.434 * Math.cos(a) * s, 0.88 + 0.079 * ribs];
  });
  kit.part(puff, shape, colors.base);
  for (let i = 0; i < 11; i++) {
    const a = i * Math.PI * 2 / 9 + side * 0.21;
    const d = i < 9 ? 0.315 + 0.022 * Math.sin(i * 19) : 0.11;
    const size = 0.127 + 0.029 * Math.sin(4.5 * i);
    const cx = side * Math.cos(a) * d, cy = Math.sin(a) * d;
    const loop = Array.from({ length: 9 }, (_, k): Point => {
      const b = a + k * 0.74 - Math.PI * 1.15;
      const r = size * (1.15 - k * 0.098);
      return [cx + side * r * Math.cos(b), cy + r * Math.sin(b),
        (i < 9 ? 0.205 : 0.341) + k * 0.013 + 0.056 * Math.sin(k * 0.35)];
    });
    kit.tuft(puff, i % 3 ? colors.mid : colors.base, loop, 0.089, 0.086, 0.41);
  }
}

function curlyFringe(head: THREE.Group, kit: ToyShapes, colors: Locks) {
  const { lock, base, mid, highlight } = colors;
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const start = 0.416 + i * 0.312;
      const path = Array.from({ length: 16 }, (_, k): Point => {
        const u = k / 15;
        const wind = Math.sin(u * Math.PI * 4.5 + i * 1.08);
        const theta = start + 0.039 * wind + 0.313 * u + s * 0.022 * Math.cos(i + u * 3);
        const x = 0.888 * Math.sin((u - 0.04) * 1.33);
        const radius = Math.sqrt(1 - (x / 0.967) ** 2);
        const y = 0.072 + 0.921 * Math.sin(theta) * radius + 0.083 * u;
        const z = -0.054 + 0.928 * Math.cos(theta) * radius - 0.057 * u;
        return [s * x, y, z];
      });
      lock(path, 0.127, 0.071, i % 2 ? mid : base, 0.68);
    }
    lock([[s * 0.349, 0.684, 0.432], [s * 0.686, 0.437, 0.419],
      [s * 0.781, 0.205, 0.207], [s * 0.818, -0.021, 0.168]], 0.133, 0.125, base, 0.34);
    lock([[s * 0.063, 0.427, 0.727], [s * 0.21, 0.541, 0.685],
      [s * 0.579, 0.381, 0.574], [s * 0.787, 0.145, 0.36],
      [s * 0.792, -0.093, 0.177]], 0.106, 0.094, base, 0.64);
    for (let i = 0; i < 4; i++) {
      const x = s * (0.117 + i * 0.18);
      const y = 0.436 + 0.018 * Math.sin(i * 2.72) - 0.021 * i * i;
      const z = Math.sqrt(0.765 - x * x - y * y);
      const spiral = Array.from({ length: 8 }, (_, k): Point => {
        const radius = 0.114 - k * 0.007;
        return [x + s * Math.sin(k * 0.783 + i) * radius, y + Math.cos(k * 0.783 + i) * radius, z - 0.042 + k * 0.015];
      });
      kit.tuft(head, i % 2 ? base : mid, spiral, 0.052, 0.055, 0.44);
    }
    kit.oval(head, metal("#f7b65b"), s * 0.837, -0.269, 0.113, 0.036, 0.036, 0.029);
    const curl: Point[] = [[s * 0.555, 0.49, 0.447], [s * 0.779, 0.252, 0.4]];
    for (let j = 0; j <= 16; j++) {
      const a = j * 0.946;
      curl.push([s * (0.808 + 0.052 * Math.sin(a)), 0.114 - j * 0.04, 0.261 + 0.06 * Math.cos(a)]);
    }
    kit.cord(head, mid, curl, 0.036, true, 42);
  }
  const loop: Point[] = [[0.24, 0.594, 0.687], [0.194, 0.465, 0.763]];
  for (let i = 0; i <= 12; i++) {
    const a = 1.33 + i * 0.48, r = 0.133 - i * 0.0067;
    loop.push([0.087 + Math.cos(a) * r, 0.346 + Math.sin(a) * r, 0.743 + i * 0.005]);
  }
  kit.tuft(head, highlight, loop, 0.038, 0.032, 0.57);
}

function bob(side: number, wispy: boolean, kit: ToyShapes, group: THREE.Group, colors: Locks) {
  const s = side;
  const { base, mid, highlight, lock, thread } = colors;
  kit.oval(group, base, 0.74 * s, -0.041, 0.104, 0.187, 0.665, 0.331).rotation.z = s * 0.08;
  for (let i = 0; i < 4; i++) {
    const d = 0.127 * i;
    const flick = wispy ? (i % 2 ? 0.178 : 0.03) : -0.11;
    lock([[s * 0.207, 0.843, 0.118 - d], [s * (0.694 + d * 0.42), 0.522, 0.29 - d * 1.5],
      [s * (0.83 + d * 0.26), -0.179, 0.298 - d * 1.67],
      [s * (0.761 + flick + 0.29 * d), -0.723 + d * 0.135 + (wispy ? 0.147 : 0), 0.245 - d * 1.53]],
    0.139, 0.191, i === 0 ? mid : base, wispy ? 0.63 : 0.36);
  }
  lock([[s * 0.09, 0.861, 0.18], [s * 0.504, 0.684, 0.473], [s * 0.738, 0.239, 0.497],
    [s * 0.779, -0.134, 0.454], [s * (wispy ? 0.924 : 0.591), -0.558, 0.372]],
  0.112, 0.094, highlight, 0.66);
  thread([[s * 0.26, 0.846, 0.259], [s * 0.683, 0.554, 0.508], [s * 0.808, 0.108, 0.535],
    [s * 0.746, -0.383, 0.476]], 0.014, mid);
  thread([[s * 0.28, 0.813, 0.195], [s * 0.928, 0.336, 0.167],
    [s * 1.033, -0.148, 0.239], [s * (wispy ? 1.12 : 0.911), -0.44, 0.24]], 0.019);
  if (wispy) {
    lock([[s * 0.51, 0.693, 0.194], [s * 0.77, 0.276, 0.462],
      [s * 0.936, -0.019, 0.489], [s * 1.108, 0.063, 0.282]], 0.098, 0.108, mid);
    thread([[s * 0.577, 0.632, 0.342], [s * 0.751, 0.188, 0.59],
      [s * 0.92, 0.045, 0.587], [s * 1.07, 0.117, 0.449]]);
  }
}

function wisps({ base, mid, highlight, lock, thread }: Locks, safari: boolean) {
  lock([[0.22, 0.847, 0.25], [-0.094, 0.732, 0.581], [-0.408, 0.381, 0.685],
    [-0.757, 0.155, 0.504]], 0.227, 0.147, mid, 0.82);
  lock([[0.026, 0.848, 0.339], [-0.472, 0.659, 0.53], [-0.729, 0.357, 0.489],
    [-0.96, 0.314, 0.253]], 0.149, 0.129, base);
  lock([[0.159, 0.86, 0.286], [0.169, 0.648, 0.654], [0.058, 0.386, 0.783],
    [-0.261, 0.201, 0.766]], 0.171, 0.112, mid);
  lock([[0.15, 0.858, 0.24], [0.409, 0.711, 0.61], [0.597, 0.411, 0.584],
    [0.877, 0.151, 0.42]], 0.172, 0.121, mid);
  lock([[0.133, 0.82, 0.33], [0.287, 0.673, 0.67], [0.354, 0.353, 0.748], [0.531, 0.203, 0.681]],
    0.105, 0.099, base);
  thread([[0.126, 0.82, 0.448], [-0.161, 0.668, 0.84], [-0.39, 0.407, 0.852], [-0.66, 0.236, 0.693]], 0.013, highlight);
  thread([[0.124, 0.746, 0.4], [0.205, 0.538, 0.849], [0.098, 0.253, 0.865], [-0.094, 0.165, 0.773]], 0.015, base);
  if (!safari) lock([[0.021, 0.837, 0.18], [0.178, 1.052, 0.194], [0.41, 1.091, 0.194],
    [0.523, 0.976, 0.218]], 0.035, 0.04, mid);
}

function cropped({ base, mid, highlight, lock, thread }: Locks) {
  for (const s of sides) {
    lock([[s * 0.108, 0.765, 0.19], [s * 0.532, 0.703, 0.459],
      [s * 0.744, 0.431, 0.40], [s * 0.816, 0.008, 0.313]], 0.189, 0.14, base);
    lock([[s * 0.492, 0.625, 0.423], [s * 0.731, 0.46, 0.417],
      [s * 0.828, 0.174, 0.286], [s * 0.923, 0.068, 0.146]], 0.09, 0.121, mid);
    lock([[s * 0.316, 0.871, 0.126], [s * 0.651, 0.662, 0.148],
      [s * 0.872, 0.457, 0.119], [s * 1.048, 0.408, -0.074]], 0.152, 0.144, base);
    lock([[s * 0.173, 0.726, 0.11], [s * 0.559, 0.778, 0.121],
      [s * 0.758, 0.691, 0.216], [s * 0.932, 0.747, 0.189]], 0.129, 0.131, mid, 0.93);
    lock([[s * 0.594, 0.634, -0.04], [s * 0.791, 0.362, 0.016],
      [s * 0.914, 0.16, 0.077], [s * 1.054, 0.11, -0.11]], 0.144, 0.139, mid);
    for (let i = 0; i < 4; i++) {
      const u = i * 0.369 + 1.655;
      const x = s * Math.sin(u), z = Math.cos(u);
      const flick = i % 2 ? 0.879 : 0.922;
      lock([[x * 0.453, 0.857, z * 0.507], [x * 0.823, 0.468, z * 0.889 - 0.091],
        [x * flick, 0.136 - 0.04 * i, z * flick - 0.167],
        [x * 0.922, -0.164 - 0.083 * i, z * 0.836 - 0.202]], 0.182, 0.129, i % 2 ? mid : base, 0.61);
    }
  }
  lock([[-0.058, 0.892, 0.242], [-0.136, 0.706, 0.632], [-0.225, 0.46, 0.782],
    [-0.525, 0.305, 0.652], [-0.653, 0.32, 0.457]], 0.211, 0.148, base, 0.7);
  lock([[-0.047, 0.848, 0.43], [-0.39, 0.688, 0.626], [-0.562, 0.417, 0.651],
    [-0.737, 0.199, 0.486]], 0.131, 0.123, mid);
  lock([[-0.374, 0.863, 0.214], [-0.032, 0.787, 0.654], [0.053, 0.513, 0.781],
    [-0.079, 0.271, 0.818], [-0.204, 0.228, 0.763]], 0.156, 0.131, mid);
  lock([[0.025, 0.862, 0.382], [0.352, 0.644, 0.711], [0.374, 0.359, 0.753],
    [0.241, 0.21, 0.717]], 0.189, 0.125, base);
  lock([[0.038, 0.877, 0.202], [0.498, 0.721, 0.511], [0.639, 0.373, 0.609],
    [0.528, 0.257, 0.662]], 0.144, 0.122, mid);
  lock([[-0.681, 0.341, 0], [-0.59, 0.734, 0.199], [-0.304, 0.94, 0.251],
    [-0.429, 1.061, 0.138]], 0.127, 0.141, mid);
  lock([[-0.34, 0.776, 0.121], [-0.156, 0.866, 0.296], [0.238, 0.983, 0.117],
    [0.323, 1.163, 0.084]], 0.151, 0.144, base);
  lock([[0.036, 0.648, 0.338], [0.296, 0.901, 0.292], [0.491, 0.925, 0.229],
    [0.615, 1.033, -0.05]], 0.119, 0.132, mid);
  thread([[0.163, 0.797, 0.53], [0.374, 0.682, 0.794],
    [0.412, 0.441, 0.872], [0.287, 0.236, 0.814]], 0.014, highlight);
}

function fringe(head: THREE.Group, kit: ToyShapes, colors: Locks) {
  const { base, mid, highlight, lock, thread } = colors;
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.196;
    const d = x * x;
    lock([[x * 0.5, 0.878, 0.271], [x * 0.91, 0.653, 0.633 - d * 0.61],
      [x + 0.023, 0.391, 0.719 - d * 0.4], [x + 0.059, 0.292 - d * 0.191 + 0.035 * Math.sin(i * 1.8), 0.719 - d * 0.6]],
    0.139, 0.075, i === -1 || i === 2 ? base : mid, 0.39);
  }
  lock([[-0.043, 0.878, 0.21], [-0.413, 0.67, 0.57],
    [-0.577, 0.44, 0.603], [-0.654, 0.203, 0.481]], 0.174, 0.105, base);
  thread([[-0.189, 0.821, 0.38], [-0.269, 0.588, 0.718], [-0.239, 0.338, 0.792]], 0.013, highlight);
  for (const side of sides) {
    kit.oval(head, metal(side === 1 ? "#ffc35a" : "#ffebbf"), -0.665, 0.372, 0.642, 0.028, 0.142, 0.035)
      .rotation.z = side * 0.84;
  }
}

export function makeHair(head: THREE.Group, kit: ToyShapes, friend: FriendId, safari: boolean) {
  const colors = brush(head, kit, friend);
  const isBob = friend === "hinata" || friend === "fuwari";
  const lower = kit.pivot(head);
  crownHair(isBob ? lower : head, kit, friend, colors.base);
  if (isBob) {
    kit.oval(lower, colors.base, 0, -0.31, -0.383, 0.817, 0.456, 0.451);
    for (const s of sides) bob(s, friend === "fuwari", kit, lower, brush(lower, kit, friend));
    if (friend === "hinata") fringe(head, kit, colors);
    else wisps(colors, safari);
  } else if (friend === "riku") cropped(colors);
  else {
    curlyFringe(head, kit, colors);
    for (const s of sides) {
      const bun = kit.pivot(lower, s * 0.809, 0.636, -0.184);
      ringlets(bun, kit, colors, s);
    }
  }
  return (pose: FriendPose) => {
    lower.rotation.z = -pose.headTilt * 0.19 + pose.step * 0.057 + pose.flutter * 0.014;
    lower.rotation.y = pose.follow * 0.72;
    lower.rotation.x = pose.hop * 0.27 + pose.dip * 0.22;
    lower.position.y = pose.hop * 0.13;
  };
}

export function safariHat(head: THREE.Group, kit: ToyShapes) {
  const hat = kit.pivot(head, 0, 0.606, -0.016);
  const canvas: Paint = "#f2ce94";
  hat.rotation.z = -0.043;
  hat.scale.set(1.082, 0.968, 1.082);
  const brim = rings(5, 64, (a, row) => {
    const [r, y] = [[0.793, 0], [1.089, -0.044], [1.108, -0.024], [1.089, 0.008], [0.892, 0.092], [0.801, 0.086]][row];
    return [Math.sin(a) * r, y - 0.023 * Math.sin(a) ** 2, Math.cos(a) * r * 1.046, row < 2 ? 0.7 : 1];
  });
  kit.part(hat, brim, canvas);
  kit.lathe(hat, canvas, [[0.88, 0.06], [0.836, 0.247], [0.743, 0.392], [0.597, 0.486], [0.372, 0.556], [0, 0.589]]);
  kit.lathe(hat, "#83975a", [[0.891, 0.082], [0.862, 0.203]]);
  kit.lathe(hat, "#ffe4ac", [[0.896, 0.07], [0.89, 0.091]]);
  kit.oval(hat, metal("#af722b"), 0, 0.577, 0, 0.106, 0.052, 0.106);
  for (const s of sides) {
    kit.cord(hat, "#c69a60", [[0, 0.589, 0], [s * 0.164, 0.536, 0.419], [s * 0.294, 0.391, 0.687],
      [s * 0.353, 0.203, 0.772]], 0.012);
    for (const x of [0.489, 0.632]) {
      kit.oval(hat, "#886044", x * s, 0.316, x < 0.5 ? 0.638 : 0.497, 0.032, 0.036, 0.036);
    }
  }
}
