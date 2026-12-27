import * as THREE from "three";
import type { SceneTheme } from "@/lib/englishTalk/sceneThemes";
import { market } from "./market";
import { elephant, puppy } from "./animals";
import { bench, fence, meadow, playground } from "./meadow";
import { classroom } from "./classroom";
import { miniatures, paintTexture } from "./diorama";

function sky(theme: SceneTheme) {
  return paintTexture(640, 320, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 211);
    g.addColorStop(0, theme.skyTop);
    g.addColorStop(0.67, theme.skyMiddle);
    g.addColorStop(1, theme.skyBottom);
    c.fillStyle = g;
    c.fillRect(0, 0, 640, 320);
    const glow = c.createRadialGradient(133, 30, 0, 133, 30, 158);
    glow.addColorStop(0, "#fffedfcd");
    glow.addColorStop(0.4, "#fff2c647");
    glow.addColorStop(1, "#fff5d400");
    c.fillStyle = glow;
    c.fillRect(0, 0, 300, 200);
  });
}

function sunshine(scene: THREE.Scene, inside: boolean) {
  const sun = new THREE.DirectionalLight(0xffefcf, inside ? 2.26 : 2.38);
  sun.position.set(-5, 7.4, 3.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6.5, bottom: -5, near: 0.2, far: 23 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00029;
  sun.shadow.normalBias = 0.019;
  sun.shadow.radius = 3.4;
  const sky = new THREE.HemisphereLight(0xfffaff, 0xffddd4, inside ? 1.93 : 1.69);
  const rim = new THREE.DirectionalLight(0xfff0cc, 1.19);
  rim.position.set(5, 2.5, -3.1);
  scene.add(sun, sky, rim);
}

export function buildPastelEnvironment(scene: THREE.Scene, location: string, theme: SceneTheme, cafe: boolean) {
  const kit = miniatures();
  const world = kit.group(scene);
  scene.background = sky(theme);
  const inside = location === "school";
  sunshine(scene, inside);
  if (inside) classroom(world, kit);
  else {
    scene.fog = new THREE.Fog(theme.skyBottom, 5.05, 16.5);
    meadow(world, kit, location, theme);
    if (location === "park") {
      fence(kit.group(world, 0, 0, -3.156), kit, false);
      playground(world, kit);
      const dog = kit.group(world, 1.819, 0, 0.148, 0.706);
      dog.rotation.y = -0.373;
      puppy(dog, kit);
    } else if (location === "zoo") {
      fence(kit.group(world, 0, 0, -1.134), kit, true);
      elephant(kit.group(world, 0.957, 0, -2.657, 1.183), kit);
      bench(kit.group(world, -2.422, 0, -1.993), kit);
    } else if (location === "shop") {
      market(world, kit, cafe);
    } else {
      fence(kit.group(world, 0, 0, -2.838), kit, false);
      const seat = kit.group(world, 1.524, 0, -1.637, 1.15);
      seat.rotation.y = -0.315;
      bench(seat, kit);
    }
  }
  kit.batch(world);
}
