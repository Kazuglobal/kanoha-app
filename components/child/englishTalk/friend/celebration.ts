import * as THREE from "three";
import type { FriendPose } from "./motion";
import { addStar, type ToyShapes } from "./shapes";
import { gloss, metal } from "./surface";

function heartGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.82);
  shape.bezierCurveTo(-0.27, -0.623, -0.919, -0.144, -0.918, 0.336);
  shape.bezierCurveTo(-0.914, 0.864, -0.268, 0.951, 0, 0.545);
  shape.bezierCurveTo(0.268, 0.951, 0.914, 0.864, 0.918, 0.336);
  shape.bezierCurveTo(0.919, -0.144, 0.27, -0.623, 0, -0.82);
  return new THREE.ExtrudeGeometry(shape, {
    curveSegments: 6, depth: 0.089, bevelSize: 0.113, bevelThickness: 0.201, bevelSegments: 3,
  });
}

/** 紙ふぶきも同じ奥行き、同じ光で描く。顔の前を覆わないように左右へ弧を描く。 */
export function makeCelebration(root: THREE.Group, kit: ToyShapes) {
  const group = kit.pivot(root);
  const heart = heartGeometry();
  const confetti = Array.from({ length: 10 }, (_, i) => {
    const piece = kit.pivot(group);
    if (i % 3 === 0) {
      kit.part(piece, heart, gloss(i % 2 ? "#ff507e" : "#fd86ae"));
      kit.oval(piece, "#ffe7e1", -0.536, 0.449, 0.288, 0.143, 0.084, 0.039).rotation.z = 0.62;
    } else {
      addStar(piece, kit, metal(i % 3 === 1 ? "#ffbf35" : "#ffeb78"), 0.95, 0, 0, 0);
    }
    return piece;
  });
  return (pose: FriendPose) => {
    const t = pose.burst;
    group.visible = t >= 0.128 && t < 1.739;
    if (!group.visible) return;
    const highFive = pose.touch > 0.075;
    confetti.forEach((piece, index) => {
      const side = index % 2 === 0 ? -1 : 1;
      const i = Math.floor(index / 2);
      const age = t - 0.128 - i * 0.092;
      const flight = age / (1.16 - 0.07 * (i % 3));
      piece.visible = flight > 0 && flight < 1;
      if (!piece.visible) return;
      const height = (2.244 - 0.327 * i) * 4 * flight * (1 - flight);
      const radius = 0.703 + (0.862 - i * 0.053) * (1 - Math.exp(-6.27 * flight));
      const scale = (0.139 - 0.016 * i) * Math.sin(Math.PI * flight) ** 0.495;
      const x = side * radius + 0.074 * Math.sin(i * 8.1 + flight * 5.11);
      const y = 1.32 + height + flight * 0.242 + (highFive ? 0.154 : 0);
      const z = 0.936 * Math.sin(3 * flight + 1.59 * index);
      piece.position.set(x, y, z);
      piece.scale.setScalar(scale);
      piece.rotation.set(0.331 * Math.sin(age * 5), side * age * 4.9 + i, side * (0.432 - age * 1.28));
    });
  };
}
