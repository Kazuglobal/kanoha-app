import * as THREE from "three";
import type { FriendId } from "@/lib/englishTalk/sceneThemes";
import { makeFriend } from "./model";
import type { PortraitRequest } from "./portraits";

/** 一覧の4人はひとつの描画領域を共有し、操作や音声を待たせずに顔を作る。 */
function prepare() {
  const canvas = new OffscreenCanvas(202, 202);
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  renderer.debug.onShaderError = () => { throw new Error("おともだちの かおを うつせません"); };
  const camera = new THREE.OrthographicCamera(-1.226, 1.226, 3.85, 1.398, 0.1, 10);
  camera.position.z = 4;
  const scene = new THREE.Scene();
  const models = new Map<FriendId, ReturnType<typeof makeFriend>>();

  return ({ friend, pose, growth }: PortraitRequest) => {
    if (gl.isContextLost()) return;
    let model = models.get(friend);
    if (!model) {
      model = makeFriend(friend, false);
      scene.add(model.root);
      models.set(friend, model);
    }
    models.forEach((actor) => { actor.root.visible = actor === model; });
    model.update(pose, growth);
    camera.top = 3.85 + growth.crownScale * 0.145;
    camera.bottom = camera.top - 2.452;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    return canvas.transferToImageBitmap();
  };
}

const draw = prepare();
self.onmessage = ({ data }: MessageEvent<PortraitRequest>) => {
  const image = draw?.(data);
  if (image) self.postMessage({ friend: data.friend, image }, { transfer: [image] });
  else self.postMessage(null);
};
