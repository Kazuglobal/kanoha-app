import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Point } from "./shapes";

type Parent = THREE.Object3D;
type Color = THREE.ColorRepresentation;

/** 模型の看板や床に使う、読み込み待ちのないテクスチャ。 */
export function paintTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function miniatures() {
  const shapes = new Map<string, THREE.BufferGeometry>();
  const colors = new Map<Color, THREE.MeshLambertMaterial>();
  const contact = paintTexture(96, 96, (c) => {
    const soft = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    soft.addColorStop(0, "#623b58ac");
    soft.addColorStop(0.47, "#58355851");
    soft.addColorStop(1, "#57325800");
    c.fillStyle = soft;
    c.fillRect(0, 0, 96, 96);
  });

  function cached(key: string, build: () => THREE.BufferGeometry) {
    if (!shapes.has(key)) shapes.set(key, build());
    return shapes.get(key)!;
  }

  function group(parent: Parent, x = 0, y = 0, z = 0, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    parent.add(g);
    return g;
  }

  function create(parent: Parent, geo: THREE.BufferGeometry, color: Color | THREE.Material, x: number, y: number, z: number) {
    if (!(color instanceof THREE.Material) && !colors.has(color)) colors.set(color, new THREE.MeshLambertMaterial({ color }));
    const mat = color instanceof THREE.Material ? color : colors.get(color)!;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = !mat.transparent;
    mesh.castShadow = mat instanceof THREE.MeshLambertMaterial;
    parent.add(mesh);
    return mesh;
  }

  function box(parent: Parent, color: Color, x: number, y: number, z: number, width: number, height: number, depth: number, bevel = 0.03) {
    const geo = bevel === 0 ? cached("box", () => new THREE.BoxGeometry()) :
      cached([width, height, depth, bevel].join("/"), () => new RoundedBoxGeometry(width, height, depth, 1, bevel));
    const mesh = create(parent, geo, color, x, y, z);
    if (bevel === 0) mesh.scale.set(width, height, depth);
    return mesh;
  }

  function ball(parent: Parent, color: Color, x: number, y: number, z: number, rx: number, ry: number, rz: number) {
    const size = Math.max(rx, ry, rz);
    const n = size < 0.127 ? 9 : size < 0.46 ? 14 : 22;
    const geo = cached("ball" + n, () => new THREE.SphereGeometry(1, n, Math.round(n * 0.68)));
    const mesh = create(parent, geo, color, x, y, z);
    mesh.scale.set(rx, ry, rz);
    return mesh;
  }

  function tube(parent: Parent, color: Color, x: number, y: number, z: number, r: number, h: number, top = r, sides = 18) {
    const ratio = top / r;
    const mesh = create(parent, cached("tube" + ratio + "/" + sides,
      () => new THREE.CylinderGeometry(ratio, 1, 1, sides)), color, x, y, z);
    mesh.scale.set(r, h, r);
    return mesh;
  }

  function bend(parent: Parent, color: Color, points: Point[], radius: number, count = 12) {
    const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return create(parent, new THREE.TubeGeometry(path, count, radius, 7), color, 0, 0, 0);
  }

  function print(parent: Parent, map: THREE.Texture, x: number, y: number, z: number, w: number, h: number, opacity = 1) {
    const mat = new THREE.MeshBasicMaterial({
      map, transparent: opacity < 1, opacity, depthWrite: opacity >= 1,
    });
    const image = create(parent, cached("flat", () => new THREE.PlaneGeometry(1, 1)), mat, x, y, z);
    image.scale.set(w, h, 1);
    return image;
  }

  function shade(parent: Parent, x: number, z: number, w: number, d: number, intensity = 0.48, y = 0.015) {
    const blob = print(parent, contact, x, y, z, w, d, intensity);
    blob.rotation.x = -Math.PI / 2;
  }

  /** 木々や花は一輪ずつ作り、最後に同形のものをまとめてから背景を一度だけ描く。 */
  function batch(parent: THREE.Group) {
    const blocks = new Map<THREE.BufferGeometry, THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>[]>();
    parent.updateMatrixWorld(true);
    parent.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.MeshLambertMaterial)) return;
      const key = object.geometry;
      if (!blocks.has(key)) blocks.set(key, []);
      blocks.get(key)!.push(object);
    });
    const material = new THREE.MeshLambertMaterial();
    for (const [geometry, parts] of blocks) {
      if (parts.length < 2) continue;
      const batch = new THREE.InstancedMesh(geometry, material, parts.length);
      parts.forEach((part, i) => {
        batch.setMatrixAt(i, part.matrixWorld);
        batch.setColorAt(i, part.material.color);
        part.removeFromParent();
      });
      batch.receiveShadow = true;
      batch.castShadow = true;
      parent.add(batch);
    }
  }
  return { create, group, box, ball, bend, tube, print, shade, batch };
}

export type Miniatures = ReturnType<typeof miniatures>;
