import type { TalkMood } from "../TalkCharacter";

export type FriendAction = "wave" | "highFive" | "dance" | "cheer" | "bow" | "idle" | "nod" | "sleepy" |
  "show" | "showRed" | "showBlue";

export interface FriendMotion {
  speaking: boolean;
  listening: boolean;
  thinking: boolean;
  mood: TalkMood;
  turnIndex: number;
  /** 直近のタッチ、またはそのターンの反応。 */
  action: FriendAction;
  age: number;
  time: number;
  mouth: number;
  round?: number;
  lookX: number;
  lookY: number;
  reduced: boolean;
}

export type ArmPose = { spread: number; bend: number; reach: number; palm: number };

export interface FriendPose {
  left: ArmPose;
  right: ArmPose;
  blink: number;
  smile: number;
  mouth: number;
  round: number;
  gaze: number;
  brow: number;
  headTilt: number;
  nod: number;
  turn: number;
  lean: number;
  twist: number;
  sway: number;
  follow: number;
  hop: number;
  dip: number;
  step: number;
  breathe: number;
  flutter: number;
  touch: number;
  offer: number;
  /** 2本を握ったまま、赤は正、青は負の方向に持ち上げる。 */
  pencilLift: number;
  burst: number;
  reveal: number;
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const arc = (t: number) => 4 * clamp(t) * (1 - clamp(t));

/** 秒で指定した動き。フレーム落ちや再生速度にかかわらず、着地して待機姿勢に戻る。 */
export function friendPose(s: FriendMotion): FriendPose {
  const t = s.reduced ? 0 : s.time;
  const a = s.reduced ? 0.65 : s.age;
  const moving = !s.reduced;
  const cycle = (a: number, length: number) => smooth(a / 0.23) * smooth((length - a) / 0.32);
  const wave = s.action === "wave" ? cycle(a, 1.65) : 0;
  const touch = s.action === "highFive" ? cycle(a, 1.36) : 0;
  const pencil = s.action === "showRed" ? 1 : s.action === "showBlue" ? -1 : 0;
  const offer = pencil || s.action === "show" ? cycle(a, 2.25) : 0;
  const peek = offer * smooth((1.18 - a) / 0.57);
  const party = s.action === "dance" || s.action === "cheer";
  const dance = s.action === "dance" ? cycle(a, 3.25) : 0;
  const cheer = party ? cycle(a, s.action === "dance" ? 3.25 : 1.8) : 0;
  const bow = s.action === "bow" ? cycle(a, 1.4) : 0;
  const kind = s.action === "nod" ? cycle(a, 2.15) : 0;
  const nod = kind * (moving ? 0.5 - 0.5 * Math.cos(a * 7.5) : 0.6);
  const sleepy = s.action === "sleepy" ? cycle(a, 2.4) * smooth(a / 0.76) : 0;
  const spin = moving && dance > 0 ? smooth((a - 0.95) / 0.92) * 2 * Math.PI : 0;
  const beat = moving ? Math.sin(a * 9.6) : 0;
  const attention = s.speaking ? 0 : s.listening ? 1 : 0;
  const think = s.thinking || (s.mood === "think" && !s.speaking) ? 1 : 0;
  const talk = s.speaking ? 1 : 0;
  const smile = Math.max(cheer, touch, wave * 0.52, offer * 0.43, s.mood === "celebrate" ? 0.53 : 0);
  const mouth = s.speaking ? (s.reduced ? 0.42 : clamp(s.mouth)) : 0;
  const accent = moving ? mouth : 0;
  const talkingHand = talk * (1 - Math.max(wave, touch, cheer, bow));
  const palmUp = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(t * 5));
  const arm = (side: -1 | 1): ArmPose => {
    const raised = side === -1 ? Math.max(wave, touch) : attention;
    const gesture = side === (s.turnIndex % 2 ? -1 : 1) ? talkingHand * palmUp : 0;
    const danceBeat = moving ? beat * side * dance : 0;
    const salutation = side === -1 ? wave * (moving ? Math.sin(a * 15) : 0) : 0;
    return {
      spread: 0.32 + 0.04 * Math.sin(t * 2) + raised * (side === 1 ? 1.08 : 1.22) + cheer * 1.47
        + gesture * 0.5 + danceBeat * 0.28 + bow * 0.22,
      bend: 0.06 + raised * (side === 1 ? 1.26 : 0.69) + cheer * 0.22 + gesture * 0.57
        + (side === 1 ? think * 0.45 : 0) + salutation * 0.31,
      reach: 0.16 + gesture * 0.64 + bow * 0.44 + raised * 0.26 + kind * 0.18
        + (side === -1 ? touch * 0.29 : think * 0.6),
      palm: Math.max(raised, cheer, gesture),
    };
  };

  const blinkPhase = (t + 0.87) % 10.35;
  const blink = 1 - smooth(Math.min(...[0.11, 3.59, 3.928, 7.432].map((beat) => Math.abs(blinkPhase - beat))) / 0.107);
  const happyEyes = (s.action === "cheer" || s.action === "dance") && a > 0.3 && a < 0.84;
  const jump = arc((a - 0.13) / 0.63) + 0.56 * arc((a - 0.82) / 0.5);
  const landing = arc(a / 0.19) + arc((a - 0.74) / 0.15) + 0.4 * arc((a - 1.29) / 0.18);
  return {
    left: arm(-1),
    right: arm(1),
    smile,
    blink: moving ? (happyEyes ? 1 : Math.max(blink, bow * 0.98, sleepy * 0.96)) : sleepy * 0.6,
    mouth,
    round: clamp(s.round ?? 0) * smooth(accent / 0.34),
    gaze: moving ? (1 - peek) * (s.lookX + (1 - Math.abs(s.lookX)) * 0.189 * Math.sin(t * 1.947)) + peek * 0.9 : 0,
    brow: attention * 0.8 + think + talk * 0.38 + accent * 0.54 + kind * 0.75,
    headTilt: think * 0.16 - attention * 0.21 + wave * 0.11 + Math.sin(t * 1.8) * 0.035
      + dance * beat * 0.15 + sleepy * 0.27 - kind * 0.095,
    nod: 0.07 + peek * 0.115 + attention * 0.08 + bow * 0.37 + think * 0.05 + nod * 0.245 + sleepy * 0.14
      + (moving ? Math.sin(t * 6.5) * 0.04 * talk - accent * 0.022 - s.lookY * 0.11 : 0),
    turn: moving ? peek * 0.16 + s.lookX * 0.24 * (1 - peek) + Math.sin(t * 1.5) * 0.045 : 0,
    lean: bow * 0.28 + attention * 0.17 + kind * 0.092 + nod * 0.065,
    sway: moving ? 0.02 * Math.sin(t * 2.289) - wave * 0.06 + offer * 0.07 + dance * Math.sin(a * 9.6 - 0.37) * 0.115 : 0,
    follow: moving ? 0.008 * Math.sin(t * 2.5) + 0.062 * dance * Math.sin(a * 9.6 - 1.32)
      - 0.147 * dance * arc((a - 0.901) / 1.1) + 0.035 * wave * Math.sin(a * 6.03) : 0,
    twist: spin + (moving ? dance * beat * 0.34 + Math.sin(t * 1.28) * 0.04 : 0),
    hop: moving && party ? jump * 0.245 + dance * Math.abs(beat) * 0.07 : 0,
    dip: moving && party ? landing * 0.08 : 0,
    step: moving ? (party ? jump * 0.54 + dance * beat * 0.65 : 0) + wave * 0.15 : 0,
    breathe: moving ? 0.014 * Math.sin(t * 2.7) : 0,
    flutter: moving ? (0.6 + cheer) * Math.sin(t * 6.2) : 0,
    offer,
    pencilLift: pencil * offer,
    touch: moving ? touch * (0.72 + 0.28 * arc((a - 0.22) / 0.55)) : touch * 0.5,
    burst: moving && (party || s.action === "highFive") ? a : -1,
    reveal: 1,
  };
}

/** フレームレートに依存せず手と体をつなぐ。発声とまばたきは遅らせない。 */
export function easePose(previous: FriendPose | undefined, target: FriendPose, seconds: number): FriendPose {
  if (!previous || seconds <= 0 || seconds > 0.25) return target;
  const amount = 1 - Math.exp(-seconds * 18.5);
  const lerp = (a: number, b: number) => a + (b - a) * amount;
  const arm = (a: ArmPose, b: ArmPose) => ({
    spread: lerp(a.spread, b.spread), bend: lerp(a.bend, b.bend),
    reach: lerp(a.reach, b.reach), palm: lerp(a.palm, b.palm),
  });
  const turn = target.twist - previous.twist;
  const arc = Math.atan2(Math.sin(turn), Math.cos(turn));
  return {
    ...target,
    left: arm(previous.left, target.left),
    right: arm(previous.right, target.right),
    twist: target.twist - arc * (1 - amount),
    headTilt: lerp(previous.headTilt, target.headTilt),
    sway: lerp(previous.sway, target.sway),
    nod: lerp(previous.nod, target.nod),
    turn: lerp(previous.turn, target.turn),
    lean: lerp(previous.lean, target.lean),
    smile: lerp(previous.smile, target.smile),
    brow: lerp(previous.brow, target.brow),
    offer: lerp(previous.offer, target.offer),
    pencilLift: lerp(previous.pencilLift, target.pencilLift),
    touch: lerp(previous.touch, target.touch),
    step: lerp(previous.step, target.step),
  };
}
