import * as THREE from "three";
import type { FriendId } from "@/lib/englishTalk/sceneThemes";
import type { FriendGrowth } from "@/lib/englishTalk/friendship";
import { makeHead } from "./head";
import { makeCelebration } from "./celebration";
import type { ArmPose, FriendPose } from "./motion";
import type { HandItem } from "./handItem";
import { propHolder } from "./props";
import { addShorts, clothesFor, dressTop, shoe, skirt, type Outfit } from "./outfits";
import { makeKeepsakes } from "./keepsakes";
import { calculateFoot, HIP_HEIGHT, LEG_LENGTH } from "./rig";
import { toyShapes, type ToyShapes } from "./shapes";
import { skinTone } from "./surface";

const SIDES = [-1, 1] as const;

/** えんぴつは手のひらと、手前に回り込む親指・4本の指ではさむ。 */
function pencilGrip(hand: THREE.Group, kit: ToyShapes, skin: ReturnType<typeof skinTone>) {
  const grip = kit.pivot(hand, 0, -0.086, 0.12);
  for (let i = 0; i < 4; i++) {
    const y = 0.037 - 0.047 * i;
    const x = 0.136 - 0.007 * i;
    kit.oval(grip, skin, x, y, 0.002, 0.039, 0.032, 0.082).rotation.y = 0.07;
    kit.oval(grip, skin, x - 0.041, y - 0.003, 0.064, 0.075 - i * 0.006, 0.031, 0.041).rotation.y = 0.29;
  }
  kit.oval(grip, skin, -0.14, -0.014, -0.004, 0.043, 0.05, 0.081);
  kit.oval(grip, skin, -0.089, 0.013, 0.073, 0.096, 0.047, 0.043).rotation.z = 0.35;
  return grip;
}

function palm(hand: THREE.Group, kit: ToyShapes, side: number, clothes: Outfit) {
  const skin = skinTone(clothes.skin);
  kit.oval(hand, skin, 0, -0.079, 0, 0.114, 0.128, 0.088);
  const thumb = kit.pivot(hand, -side * 0.093, -0.072, 0.039);
  kit.oval(thumb, skin, 0, -0.025, 0.008, 0.056, 0.088, 0.05);
  const digits = kit.pivot(hand, 0, -0.121, 0.023);
  for (const [i, length] of [0.075, 0.088, 0.08, 0.061].entries()) {
    const angle = side * (i - 1.5);
    kit.oval(digits, skin, angle * 0.057, -length * 0.775, 0, 0.0315, length, 0.037).rotation.z = angle * 0.162;
  }
  const grip = side === 1 ? pencilGrip(hand, kit, skin) : undefined;
  return (amount: number, item?: HandItem) => {
    if (grip) {
      grip.visible = item === "pencils" || item === "pencil" || item === "redPencil" || item === "bluePencil";
      grip.scale.x = item === "pencils" ? 1 : 0.65;
      digits.visible = thumb.visible = !grip.visible;
    }
    const holding = !!item;
    digits.rotation.x = holding ? -1.51 : -0.89 * (1 - amount);
    digits.scale.x = 0.875 + 0.18 * amount;
    thumb.rotation.z = -side * (holding ? -0.57 : 0.22 + 0.76 * amount);
    thumb.position.z = holding ? 0.091 : 0.039;
  };
}

function sleeve(shoulder: THREE.Group, elbow: THREE.Group, kit: ToyShapes, colors: Outfit, safari: boolean) {
  const warm = safari ? "#fff7e0" : colors.jacket;
  kit.lathe(shoulder, warm, [[0, -0.458], [0.097, -0.417, 0.87], [0.145, -0.376], [0.158, -0.304],
    [0.139, -0.24, 0.92], [0.155, -0.203], [0.172, -0.068], [0.146, 0.039], [0.074, 0.076], [0, 0.086]], 1, 21);
  kit.lathe(elbow, warm, [[0, -0.34], [0.103, -0.32, 0.85], [0.153, -0.271], [0.174, -0.215],
    [0.147, -0.168, 0.91], [0.16, -0.13], [0.15, -0.043], [0.132, 0.052], [0.084, 0.106], [0, 0.124]], 1, 21);
  kit.lathe(elbow, colors.cuff, [[0, -0.369, 0.74], [0.104, -0.364], [0.116, -0.328], [0.124, -0.288], [0.101, -0.267]], 1, 20);
  for (const index of [-2, -1, 0, 1, 2]) {
    const a = index * 0.51;
    kit.oval(elbow, warm, Math.sin(a) * 0.115, -0.327, Math.cos(a) * 0.115, 0.008, 0.034, 0.008);
  }
}

function arm(parent: THREE.Group, kit: ToyShapes, side: number, colors: Outfit, safari: boolean) {
  const shoulder = kit.pivot(parent, 0.332 * side, 1.651, -0.005);
  const elbow = kit.pivot(shoulder, 0, -0.34, 0);
  const hand = kit.pivot(elbow, 0, -0.354, 0);
  sleeve(shoulder, elbow, kit, colors, safari);
  const fingers = palm(hand, kit, side, colors);
  const hold = propHolder(hand, kit);
  const upright = new THREE.Quaternion();
  const palmOut = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 2.98 * side);
  return (pose: ArmPose, touch: number, flutter: number, item?: HandItem, offer = 0, pencilLift = 0) => {
    // ひじから先を顔より少し手前へ。横髪の長い子でも手のひらが見える。
    shoulder.position.z = (item ? 0.212 + offer * 0.018 : 0.178 * pose.palm) - 0.005;
    shoulder.position.x = side * (0.332 + (item ? 0.057 : 0.059 * pose.palm) + 0.016 * offer);
    elbow.position.y = -0.34 - 0.034 * offer;
    hand.position.y = -0.354 - 0.022 * offer;
    if (item) {
      shoulder.rotation.set(-0.457 + 0.14 * offer, 0, side * (0.984 - offer * 0.106), "ZXY");
      elbow.rotation.set(-0.212 + offer * 0.106, 0, side * (0.626 + 0.13 * pose.palm + 0.218 * offer));
    } else {
      shoulder.rotation.set(-pose.reach, 0, side * pose.spread, "ZXY");
      elbow.rotation.set(-0.094 - 0.195 * pose.palm, 0, side * pose.bend);
    }
    hand.rotation.set(-0.137 * pose.palm, 0, 0);
    if (item || touch) {
      upright.copy(shoulder.quaternion).multiply(elbow.quaternion).invert();
      if (item) hand.quaternion.copy(upright);
      else hand.quaternion.slerp(upright.multiply(palmOut), touch);
    }
    hold(item, flutter, pencilLift);
    hand.scale.setScalar(1 + 0.939 * touch + 0.314 * offer);
    fingers(pose.palm, item);
  };
}

function leg(parent: THREE.Group, kit: ToyShapes, side: -1 | 1, colors: Outfit) {
  const hip = kit.pivot(parent, side * 0.193, HIP_HEIGHT, 0);
  const skin = skinTone(colors.skin);
  kit.lathe(hip, skin, [[0, -0.546], [0.079, -0.519], [0.121, -0.452], [0.144, -0.209, 0.91],
    [0.161, -0.074, 0.74], [0.123, 0.077, 0.7], [0, 0.104]], 1.06, 19);
  if (colors.shorts) addShorts(hip, side, kit, colors);
  const knee = kit.pivot(hip, 0, -LEG_LENGTH, 0);
  kit.oval(knee, skin, 0, -0.107, 0, 0.117, 0.212, 0.122);
  kit.lathe(knee, "#fff8e9", [[0, -0.46], [0.107, -0.426, 0.81], [0.101, -0.341], [0.12, -0.25], [0.128, -0.115], [0, -0.123]], 1, 19);
  kit.lathe(knee, colors.leather ? "#9fb395" : colors.trim, [[0.126, -0.19], [0.134, -0.157], [0.13, -0.125]], 1, 19);
  kit.lathe(knee, "#fffbed", [[0.128, -0.144], [0.138, -0.115], [0.127, -0.089], [0, -0.094]], 1, 19);
  const foot = shoe(knee, side, kit, colors);
  return (pose: FriendPose) => {
    const { thigh, knee: bend, ankle } = calculateFoot(side, pose);
    hip.rotation.x = thigh;
    knee.rotation.x = bend;
    foot.rotation.x = ankle;
  };
}

/** ひとりずつ同じ骨格を使い、服と髪としぐさを変える。 */
export function makeFriend(friend: FriendId, safari: boolean) {
  const root = new THREE.Group();
  const kit = toyShapes();
  const base = kit.pivot(root);
  const waist = kit.pivot(base, 0, HIP_HEIGHT, 0);
  const top = kit.pivot(waist, 0, -HIP_HEIGHT, 0);
  const clothes = clothesFor(friend, safari);
  const head = makeHead(top, kit, friend, safari);
  dressTop(top, kit, friend, clothes, safari);
  const hem = clothes.shorts ? null : skirt(base, kit, clothes);
  const legs = SIDES.map((side) => leg(base, kit, side, clothes));
  const arms = SIDES.map((side) => arm(top, kit, side, clothes, safari));
  const decorate = makeKeepsakes(top, head.head, kit, safari);
  const celebrate = makeCelebration(root, kit);
  kit.batch(root);
  return {
    root, faceMap: kit.material.uniforms.faceMap.value as THREE.CanvasTexture,
    update(pose: FriendPose, growth: FriendGrowth, item?: HandItem) {
      base.position.y = pose.hop - pose.dip;
      base.rotation.y = pose.twist;
      waist.rotation.set(pose.lean, -pose.follow * 0.39, pose.sway, "ZXY");
      waist.position.y = HIP_HEIGHT + pose.breathe;
      if (hem) {
        hem.rotation.x = -0.17 * Math.abs(pose.step) - pose.dip * 1.68;
        hem.rotation.z = 0.054 * pose.step + pose.follow * 0.517;
        hem.rotation.y = pose.follow;
        hem.scale.x = hem.scale.z = 1 + pose.hop * 0.251;
      }
      head.update(pose);
      arms[0](pose.left, pose.touch, pose.flutter);
      arms[1](pose.right, 0, pose.flutter, item, item ? pose.offer : 0, pose.pencilLift);
      legs.forEach((move) => move(pose));
      decorate(growth, pose);
      celebrate(pose);
    },
  };
}
