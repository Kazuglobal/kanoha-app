import * as THREE from "three";
import { figurineMaterial, fuseParts, type Paint } from "./surface";

export type Point = [number, number, number];
type Profile = [number, number, number?][];

/** 断面をつなぎ、継ぎ目の法線も連続させる。陰の濃さは頂点に持たせる。 */
export function rings(
  steps: number, sides: number,
  sample: (angle: number, row: number, t: number) => [number, number, number, number?],
  closed = true,
) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = [], shade: number[] = [];
  for (let j = 0; j <= steps; j++) {
    for (let i = 0; i < sides; i++) {
      const [x, y, z, light] = sample(Math.PI * 2 * i / (closed ? sides : sides - 1), j, j / steps);
      positions.push(x, y, z);
      uv.push(i / sides, j / steps);
      shade.push(light ?? 1);
      if (j === steps || (!closed && i === sides - 1)) continue;
      const a = j * sides + i;
      const b = j * sides + (i + 1) % sides;
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geom.setAttribute("shade", new THREE.Float32BufferAttribute(shade, 1));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/** 毛束や布の縁。描く向きが変わっても前の断面に沿わせ、ねじれを避ける。 */
function strandGeometry(
  route: Point[], width: number, depth: number, thickness: (t: number) => number,
  steps: number, sides: number,
) {
  const curve = new THREE.CatmullRomCurve3(route.map((p) => new THREE.Vector3(...p)));
  const tangent = curve.getTangent(0);
  const side = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
  if (side.lengthSq() < 0.01) side.set(1, 0, 0);
  const outside = new THREE.Vector3(), center = new THREE.Vector3(), point = new THREE.Vector3();
  let last = -1;
  return rings(steps, sides, (a, j, t) => {
    if (j !== last) {
      curve.getPoint(t, center);
      curve.getTangent(t, tangent);
      outside.crossVectors(tangent, side).normalize();
      side.crossVectors(outside, tangent).normalize();
      last = j;
    }
    const s = Math.max(0.004, thickness(t));
    point.copy(center).addScaledVector(side, Math.cos(a) * s * width)
      .addScaledVector(outside, Math.sin(a) * s * depth);
    return [point.x, point.y, point.z, 0.88 + 0.12 * Math.sin(t * Math.PI) ** 0.5];
  });
}

/** 製作中の部品は同じ球を利用し、関節ごとのメッシュにまとめてから描画する。 */
export function toyShapes() {
  const sphere = new THREE.SphereGeometry(1, 36, 22);
  const medium = new THREE.SphereGeometry(1, 18, 14);
  const tiny = new THREE.SphereGeometry(1, 10, 7);
  const material = figurineMaterial();
  function place<T extends THREE.Object3D>(parent: THREE.Object3D, obj: T, x: number, y: number, z: number) {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function pivot(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
    return place(parent, new THREE.Group(), x, y, z);
  }
  function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, paint: Paint, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData.paint = paint;
    return place(parent, mesh, x, y, z);
  }
  function oval(parent: THREE.Object3D, paint: Paint, x: number, y: number, z: number, w: number, h: number, d: number) {
    const r = Math.max(w, h, d);
    const mesh = part(parent, r < 0.125 ? tiny : r < 0.49 ? medium : sphere, paint, x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  }
  function lathe(parent: THREE.Object3D, paint: Paint, profile: Profile, depth = 1, sides = 32) {
    const geom = rings(profile.length - 1, sides, (a, i) => {
      const [r, y, shade] = profile[i];
      return [Math.sin(a) * r, y, Math.cos(a) * r * depth, shade];
    });
    return part(parent, geom, paint);
  }
  function cord(parent: THREE.Object3D, paint: Paint, points: Point[], r: number, taper = false, count = 10) {
    return part(parent, strandGeometry(points, r, r,
      (t) => taper ? Math.sin(t * Math.PI) ** 0.48 : 1, count, 7), paint);
  }
  function tuft(parent: THREE.Object3D, paint: Paint, points: Point[], width: number, depth: number, tips = 0.78) {
    return part(parent, strandGeometry(points, width, depth,
      (t) => Math.sin(Math.PI * (0.16 + 0.84 * t)) ** tips, 15, 12), paint);
  }
  function batch(parent: THREE.Object3D) {
    fuseParts(parent, material);
  }
  return { material, part, pivot, oval, lathe, cord, tuft, batch };
}

export type ToyShapes = ReturnType<typeof toyShapes>;

export function addStar(parent: THREE.Object3D, kit: ToyShapes, color: Paint, size: number, x: number, y: number, z: number) {
  const shape = new THREE.Shape();
  const pt = (i: number) => {
    const a = i * Math.PI / 5;
    const r = size * (i % 2 ? 0.57 : 1);
    return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r);
  };
  for (let i = 0; i < 10; i++) {
    const p = pt(i), before = p.clone().lerp(pt(i - 1), 0.18), after = p.clone().lerp(pt(i + 1), 0.18);
    if (i === 0) shape.moveTo(before.x, before.y);
    else shape.lineTo(before.x, before.y);
    shape.quadraticCurveTo(p.x, p.y, after.x, after.y);
  }
  shape.closePath();
  return kit.part(parent, new THREE.ExtrudeGeometry(shape, {
    curveSegments: 3, depth: size * 0.16, bevelSize: size * 0.075, bevelThickness: size * 0.11, bevelSegments: 2,
  }), color, x, y, z);
}
