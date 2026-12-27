import { describe, expect, it } from "vitest";
import { Group } from "three";
import { buildProp } from "@/components/child/englishTalk/friend/props";
import { toyShapes } from "@/components/child/englishTalk/friend/shapes";
import {
  calculateFoot, dragAxis, fitFigure, FOOT_HEIGHT, HIP_HEIGHT, LEG_LENGTH, settleTurn, studioCamera, turnFromDrag,
} from "@/components/child/englishTalk/friend/rig";
import { motionBudget, portraitPixels } from "@/components/child/englishTalk/friend/quality";
import { revealScale } from "@/components/child/englishTalk/friend/keepsakes";
import { easePose, friendPose, type FriendAction } from "@/components/child/englishTalk/friend/motion";

const pose = (action: FriendAction, age: number) => friendPose({
  action, age, time: age, speaking: false, listening: false, thinking: false, mood: "happy",
  mouth: 0, turnIndex: 0, lookX: 0, lookY: 0, reduced: false,
});

describe("おともだちの 3D ステージ", () => {
  it("支える足はしゃがんでも地面につき、ひざを曲げた足は地面に潜らない", () => {
    for (const action of ["idle", "wave", "cheer", "dance", "bow"] as const) {
      for (let i = 0; i <= 100; i++) {
        const frame = pose(action, i * 0.04);
        const elevations = ([-1, 1] as const).map((side) => {
          const { thigh, knee, ankle } = calculateFoot(side, frame);
          const along = Math.cos(thigh) + Math.cos(thigh + knee);
          expect(Math.abs(thigh + knee + ankle)).toBeLessThan(0.65);
          return HIP_HEIGHT - frame.dip - FOOT_HEIGHT - LEG_LENGTH * along;
        });
        expect(Math.min(...elevations)).toBeCloseTo(0, 5);
      }
    }
  });

  it("小さな端末から大画面まで、かざりと足に必要な幅と高さを確保する", () => {
    for (const [w, h] of [[124, 123], [151, 236], [296, 341], [760, 920]]) {
      const scale = fitFigure(w, h);
      expect(scale * 4.04).toBeLessThanOrEqual(h);
      expect(scale * 2.58).toBeLessThanOrEqual(w);
      expect(scale).toBeGreaterThan(0);
    }
    expect(fitFigure(0, 0)).toBe(0);
  });

  it("横にドラッグした分だけ体を左右に回す。タップの揺れでは回さない", () => {
    expect(turnFromDrag(6, 200)).toBe(0);
    expect(turnFromDrag(45, 200)).toBeGreaterThan(0.2);
    expect(turnFromDrag(-45, 200)).toBeCloseTo(-turnFromDrag(45, 200));
    expect(turnFromDrag(2000, 10)).toBeLessThanOrEqual(Math.PI);
    expect(turnFromDrag(150, 0)).toBe(0);
  });

  it("全身のときは上に余白が残り、拡大時はジャンプにもカメラがついてくる", () => {
    for (const [width, height] of [[288, 310], [361, 396], [520, 320], [898, 565]]) {
      for (const explorer of [true, false]) {
        const wide = studioCamera(width, height, 0, 1, 0.31, explorer);
        const near = studioCamera(width, height, 1, 1, 0, explorer);
        const jump = studioCamera(width, height, 1, 1, 0.31, explorer);
        const limit = explorer ? 4.4 : 4.17;
        expect(wide.y).toBeGreaterThan(0);
        expect(wide.size * limit + wide.y).toBeLessThan(height);
        expect(near.size).toBeGreaterThan(wide.size);
        expect(jump.y).toBeLessThan(near.y);
        expect(jump.size * limit + jump.y).toBeLessThan(height);
      }
    }
  });

  it("持ち物は手元に目を向けてから見せる。顔を拡大しても小物が画面に残る", () => {
    const present = pose("show", 0.68);
    expect(present.offer).toBeGreaterThan(0.9);
    expect(present.gaze).toBeGreaterThan(0.7);
    expect(pose("show", 1.55).gaze).toBeLessThan(0.3);
    expect(pose("show", 2.5).offer).toBe(0);
    for (const [width, height] of [[288, 300], [347, 390], [730, 360], [898, 565]]) {
      const normal = studioCamera(width, height, 1, 1, 0, true);
      const toy = studioCamera(width, height, 1, 1, 0, true, 1);
      expect(toy.size).toBeLessThan(normal.size);
      expect(toy.size * 1.55).toBeLessThan(width / 2);
      expect(toy.y + 1.3 * toy.size).toBeGreaterThan(0);
      expect(toy.y + 4.06 * toy.size).toBeLessThan(height);
    }
  });

  it("色を聞きくらべるときは選んだ方を上げ、なめらかに持ち替えて元に戻す", () => {
    const red = pose("showRed", 0.66);
    const blue = pose("showBlue", 0.66);
    expect(red.pencilLift).toBe(1);
    expect(blue.pencilLift).toBe(-1);
    expect(red.gaze).toBeGreaterThan(0.7);
    expect(Math.abs(easePose(red, blue, 0.05).pencilLift)).toBeLessThan(0.5);
    expect(pose("showRed", 2.6).pencilLift).toBe(0);
    expect(pose("show", 0.66).pencilLift).toBe(0);
  });

  it("赤と青の高さが変わっても、2本の軸が指の中を通る", () => {
    const pair = new Group();
    const move = buildProp(pair, toyShapes(), "pencils")!;
    expect(pair.children).toHaveLength(2);
    for (const lift of [-1, -0.6, 0, 0.5, 1]) {
      move(0, lift);
      for (const [i, stick] of pair.children.entries()) {
        const along = (-0.054 - stick.position.y) / Math.cos(stick.rotation.z);
        const center = stick.position.x - along * Math.sin(stick.rotation.z);
        expect(along).toBeGreaterThan(-0.21);
        expect(along).toBeLessThan(0.39);
        expect(center).toBeCloseTo(i === 0 ? -0.064 : 0.064, 4);
      }
    }
  });

  it("ふえたかざりだけが弾み、最後は記録した大きさになる", () => {
    expect(revealScale(0.7, 0.8, 0)).toBeCloseTo(0.7);
    expect(revealScale(0.7, 0.8, 0.625)).toBeGreaterThan(0.8);
    expect(revealScale(0.7, 0.8, 1)).toBe(0.8);
    expect(revealScale(0, 0, 0.6)).toBe(0);
  });

  it("縦スクロール、小さな揺れ、回転を区別し、放した後は正面へ戻る", () => {
    expect(dragAxis(7, 6)).toBe("pending");
    expect(dragAxis(-13, 21)).toBe("scroll");
    expect(dragAxis(115, 23)).toBe("rotate");
    expect(settleTurn(-2, 0)).toBeCloseTo(-2);
    expect(settleTurn(-2, 0.1)).toBeGreaterThan(-2);
    expect(settleTurn(-2, 0.1)).toBeLessThan(0);
    expect(settleTurn(1.1, 1)).toBe(0);
  });

  it("ポーズは時間でつなぎ、口の形だけは音声と同時に変える。回転の切れ目で逆回りしない", () => {
    const initial = { ...pose("wave", 0.58), twist: 2 * Math.PI - 0.042 };
    const target = { ...pose("idle", 2), twist: 0.02, mouth: 0.933 };
    const first = easePose(initial, target, 1 / 60);
    expect(first.mouth).toEqual(0.933);
    expect(first.left.spread).toBeLessThan(initial.left.spread);
    expect(first.left.spread).toBeGreaterThan(target.left.spread);
    expect(Math.sin(first.twist)).toBeGreaterThan(Math.sin(initial.twist));
    expect(Math.cos(first.twist)).toBeGreaterThan(0.98);
    expect(easePose(first, target, 1 / 60).left.spread).toBeCloseTo(easePose(initial, target, 1 / 30).left.spread, 5);
    expect(easePose(initial, target, 2)).toEqual(target);
  });
  it("最初のひっかかりだけで画質を落とさず、負荷が続いたときは動作中だけ軽くする", () => {
    const sample = motionBudget();
    for (const ms of [0, 900, 85, 16, 33, 51, 32, 50]) expect(sample(ms, true)).toBe(false);
    for (let i = 0; i < 5; i++) sample(74, true);
    expect(sample(81, true)).toBe(true);
    expect(sample(85, false)).toBe(false);
    expect(sample(27, true)).toBe(true);
    for (let i = 0; i < 48; i++) expect(sample(49, false)).toBe(false);
    expect(sample(46, true)).toBe(false);
  });

  it("ズームの途中では毎コマ描画用のメモリを確保しない", () => {
    const density = (size: number) => portraitPixels(size, 100, 173, 1.2, false);
    expect(density(100)).toBeLessThan(density(171));
    expect(new Set(Array.from({ length: 74 }, (_, i) => density(100 + i))).size).toBe(2);
    expect(portraitPixels(710, 705, 870, 2, false)).toBeLessThanOrEqual(284);
    expect(portraitPixels(354, 101, 354, 2, true)).toBeLessThan(240);
    expect(portraitPixels(5, 5, 5, 1, true)).toBeGreaterThanOrEqual(32);
  });
});
