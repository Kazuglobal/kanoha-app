import * as THREE from "three";
import { getLipRoundness, getMouthOpening, type TalkVoiceStatus } from "@/lib/audio/talkVoiceMotion";
import { getSceneLocation, getSceneTheme } from "@/lib/englishTalk/sceneThemes";
import type { FriendGrowth } from "@/lib/englishTalk/friendship";
import type { TalkMood } from "../TalkCharacter";
import { buildPastelEnvironment } from "./backdrop";
import { createPortrait } from "./composite";
import { disposeStage } from "./resources";
import { motionBudget } from "./quality";
import { paintFriend } from "./fallback";
import type { HandItem } from "./handItem";
import { makeFriend } from "./model";
import { fitFigure, studioCamera } from "./rig";
import { installTurntable } from "./turntable";
import { easePose, friendPose, type FriendMotion, type FriendPose } from "./motion";

export interface LiveScene {
  action: FriendMotion["action"];
  key: string;
  mood: TalkMood;
  turnIndex: number;
  growth: FriendGrowth;
  voice: TalkVoiceStatus;
  listening: boolean;
  checking: boolean;
  item?: HandItem;
  camera?: "full" | "close";
  correct?: boolean;
}

interface Layout {
  width: number;
  height: number;
  x: number;
  y: number;
  size: number;
  closeSize?: number;
}

/** 同じ WebGL コンテキストに、奥行きのある背景とタッチ位置にぴったり合う人物を重ねる。 */
function createStage(canvas: HTMLCanvasElement, sceneId: string) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return;
  // 開発時の再マウントでも、前の CanvasTexture の読み込み設定を引き継がない。
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false });
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.debug.onShaderError = () => { throw new Error("3Dで うつせません"); };
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const theme = getSceneTheme(sceneId);
  const location = getSceneLocation(sceneId);
  const environment = new THREE.Scene();
  const view = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
  buildPastelEnvironment(environment, location, theme, sceneId === "cafe");
  // 動かない建物や家具はサイズが変わったときだけ描き、発話中の負荷を下げる。
  const background = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true,
  });

  const front = new THREE.Scene();
  const portrait = createPortrait(renderer, background.texture);
  const actor = makeFriend(theme.friend, location === "zoo");
  front.add(actor.root);
  let projected = "";

  return {
    resize(layout: Layout, dpr: number) {
      const { width, height } = layout;
      portrait.resize(layout, dpr);
      const resolution = [width, height, dpr].join("/");
      if (projected === resolution) return;
      projected = resolution;
      renderer.setDrawingBufferSize(width, height, dpr);
      const supersample = Math.max(1, 1.28 / dpr);
      background.setSize(Math.round(canvas.width * supersample), Math.round(canvas.height * supersample));
      view.aspect = width / height;
      view.position.set(0, 1.478, THREE.MathUtils.clamp(6.85 - 1.294 * view.aspect, 4.306, 5.52));
      view.lookAt(0, 1.05, 0);
      view.updateProjectionMatrix();
      renderer.setRenderTarget(background);
      renderer.clear();
      renderer.render(environment, view);
      renderer.setRenderTarget(null);
    },
    paint(layout: Layout, pose: FriendPose, growth: FriendGrowth, scale: number, item?: HandItem, feet = layout.y, light = false) {
      actor.update(pose, growth, item);
      portrait.render(front, pose, scale, feet, light);
    },
    dispose() {
      portrait.dispose();
      actor.faceMap.dispose();
      background.dispose();
      disposeStage(environment, front);
      renderer.dispose();
    },
  };
}

export function mountScene(
  sceneId: string, canvas: HTMLCanvasElement, flat: HTMLCanvasElement, slot: HTMLElement,
  state: { current: LiveScene },
) {
  let stage: ReturnType<typeof createStage>;
  try {
    stage = createStage(canvas, sceneId);
  } catch {
    // WebGL が無効なタブレットなどでは、同じ表情の 2D 版に切り替える。
  }
  const friend = getSceneTheme(sceneId).friend;
  let dpr = 1;
  let turning: ReturnType<typeof installTurntable> | undefined;
  let lastPose: FriendPose | undefined;
  let drawn = "";
  let zoom = 0;
  let carrying = 0;
  let hearts = state.current.growth.total;
  let receivedAt = -Infinity;
  const safari = getSceneLocation(sceneId) === "zoo";
  let layout: Layout;
  let ctx: CanvasRenderingContext2D | null = null;
  let lastKey = "";
  let action = state.current.action;
  let since = 0;
  let lastFrame = 0;
  let frameId = 0;
  let lookX = 0;
  let lookY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let visible = true;
  const budget = motionBudget();
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const showFallback = () => {
    turning?.dispose();
    turning = undefined;
    stage?.dispose();
    stage = undefined;
    slot.parentElement!.dataset.view = "flat";
    ctx = flat.getContext("2d");
    canvas.style.visibility = "hidden";
    flat.style.visibility = "visible";
    lastFrame = 0;
  };
  const show3D = () => {
    canvas.style.visibility = "visible";
    flat.style.visibility = "hidden";
    turning = installTurntable(slot, motion);
  };
  if (stage) show3D();
  else showFallback();

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const box = slot.getBoundingClientRect();
    layout = {
      width: Math.max(1, rect.width), height: Math.max(1, rect.height),
      x: box.left + box.width / 2 - rect.left, y: rect.bottom - box.bottom,
      size: state.current.camera
        ? studioCamera(rect.width, rect.height, 0, 0, 0, safari).size : fitFigure(box.width, box.height),
      closeSize: state.current.camera
        ? studioCamera(rect.width, rect.height, 1, 0, 0, safari).size : undefined,
    };
    dpr = THREE.MathUtils.clamp(window.devicePixelRatio || 1, 1.2, 2);
    try {
      stage?.resize(layout, dpr);
    } catch {
      showFallback();
    }
    flat.width = Math.round(box.width * dpr);
    flat.height = Math.round(box.height * dpr);
    lastFrame = 0;
  };

  function render(now: number) {
    frameId = window.requestAnimationFrame(render);
    const live = state.current;
    if (hearts !== live.growth.total) {
      if (live.correct && hearts < live.growth.total) receivedAt = now;
      hearts = live.growth.total;
    }
    const changed = live.key !== lastKey;
    if (changed) {
      lastKey = live.key;
      action = live.action;
      since = now;
    }
    const age = (now - since) / 1000;
    const rotation = turning?.angle(now) ?? 0;
    const active = age < 3.3 || live.voice === "playing" || live.listening;
    // 動きを減らす設定では、操作または会話の状態に変化があるときだけ描く。
    const still = motion.matches ? [live.key, live.voice, live.listening, live.checking, rotation, live.item, live.camera].join("/") : "";
    if (still && still === drawn && lastFrame) return;
    const limit = rotation || Math.abs(lookX - pointerX) > 0.11 ? 14 : active ? 31 : 47;
    if (!still && !changed && lastFrame > 0 && now - lastFrame < limit) return;
    const elapsed = lastFrame ? (now - lastFrame) / 1000 : 0;
    const blend = 1 - Math.exp(-10 * elapsed);
    lastFrame = now;
    drawn = still;
    lookX += (pointerX - lookX) * blend;
    lookY += (pointerY - lookY) * blend;
    const target = friendPose({
      action, age, time: now / 1000, turnIndex: live.turnIndex, mood: live.mood,
      speaking: live.voice === "playing", listening: live.listening,
      thinking: live.checking, mouth: getMouthOpening(), round: getLipRoundness(),
      lookX, lookY, reduced: motion.matches,
    });
    const pose = motion.matches ? target : easePose(lastPose, target, elapsed);
    if (!motion.matches) pose.reveal = Math.min(1, (now - receivedAt) / 960);
    lastPose = pose;
    // 手で回した角度はダンスの向きに加える。次のコマの補間には含めない。
    const view = rotation ? { ...pose, twist: pose.twist + rotation, follow: pose.follow - 0.031 * rotation } : pose;
    const zoomTo = live.camera === "close" ? 1 : 0;
    const cameraEase = motion.matches || !elapsed ? 1 : blend;
    zoom += (zoomTo - zoom) * cameraEase;
    carrying += ((live.item ? 1 : 0) - carrying) * cameraEase;
    if (Math.abs(zoomTo - zoom) < 0.001) zoom = zoomTo;
    const scale = layout.size * ((safari ? 0.907 : 0.945) + 0.00245 * Math.min(live.growth.total, 16));
    const camera = live.camera
      ? studioCamera(layout.width, layout.height, zoom, live.growth.crownScale, pose.hop, safari, carrying)
      : { size: scale, y: layout.y };
    if (stage) {
      try {
        const moving = !motion.matches && (active || !!rotation || zoom !== zoomTo);
        const light = budget(elapsed * 1000, moving);
        stage.paint(layout, view, live.growth, camera.size, live.item, camera.y, light);
        return;
      } catch {
        showFallback();
      }
    }
    if (ctx) paintFriend(ctx, friend, camera.size * dpr, pose, live.growth, live.item, false, safari,
      live.camera ? camera.y * dpr : undefined);
  }

  const move = (event: PointerEvent) => {
    const box = slot.getBoundingClientRect();
    pointerX = THREE.MathUtils.clamp((event.clientX - box.left) * 2 / box.width - 1, -1, 1);
    pointerY = THREE.MathUtils.clamp(1 - (event.clientY - box.top) * 2 / box.height, -1, 1);
  };
  const leave = () => { pointerX = 0; pointerY = 0; };
  const visibility = () => {
    window.cancelAnimationFrame(frameId);
    if (visible && !document.hidden) {
      lastFrame = 0;
      frameId = window.requestAnimationFrame(render);
    }
  };
  const lostContext = (event: Event) => {
    event.preventDefault();
    showFallback();
  };
  const restoreContext = () => {
    if (stage) return;
    try {
      stage = createStage(canvas, sceneId);
      if (stage) {
        show3D();
        resize();
      }
    } catch {
      showFallback();
    }
  };
  const observer = new ResizeObserver(resize);
  const intersection = typeof IntersectionObserver === "undefined" ? undefined :
    new IntersectionObserver(([entry]) => {
      if (visible === entry.isIntersecting) return;
      visible = entry.isIntersecting;
      visibility();
    });
  intersection?.observe(slot);
  observer.observe(canvas);
  observer.observe(slot);
  const button = slot.parentElement!;
  button.addEventListener("pointermove", move);
  button.addEventListener("pointerleave", leave);
  button.addEventListener("pointercancel", leave);
  canvas.addEventListener("webglcontextrestored", restoreContext);
  canvas.addEventListener("webglcontextlost", lostContext);
  document.addEventListener("visibilitychange", visibility);
  resize();
  visibility();
  return () => {
    window.cancelAnimationFrame(frameId);
    observer.disconnect();
    intersection?.disconnect();
    button.removeEventListener("pointermove", move);
    button.removeEventListener("pointerleave", leave);
    button.removeEventListener("pointercancel", leave);
    turning?.dispose();
    delete button.dataset.view;
    canvas.removeEventListener("webglcontextrestored", restoreContext);
    canvas.removeEventListener("webglcontextlost", lostContext);
    document.removeEventListener("visibilitychange", visibility);
    stage?.dispose();
  };
}
