import { describe, expect, it } from "vitest";
import { handItemFor } from "@/components/child/englishTalk/friend/handItem";
import { friendPose, type FriendMotion } from "@/components/child/englishTalk/friend/motion";
import { getTalkTurn } from "@/lib/curriculum/englishTalkScenes";
import { exchangeFor } from "@/lib/englishTalk/judge";
import { FRUIT_INFO } from "@/lib/englishTalk/context";

const frame = (values: Partial<FriendMotion> = {}) => friendPose({
  action: "idle", age: 0.43, time: 4.34, mood: "happy", turnIndex: 0, speaking: false,
  mouth: 0, lookX: 0, lookY: 0, listening: false, thinking: false, reduced: false, ...values,
});

describe("おともだちの動き", () => {
  it("声が出たときだけ口が開き、聞くときは耳に手を寄せる", () => {
    expect(frame({ mouth: 1 }).mouth).toBe(0);
    expect(frame({ speaking: true, mouth: 0.73 }).mouth).toBe(0.73);
    const listening = frame({ listening: true });
    expect(listening.lean).toBeGreaterThan(0);
    expect(listening.right.bend).toBeGreaterThan(frame().right.bend);
    expect(frame({ lookX: -1 }).turn).toBeLessThan(0);
  });

  it("唇の丸みは発声中だけ。口を閉じたり動きを抑えたりしたら戻す", () => {
    const speaking = { speaking: true, mouth: 0.65, round: 0.92 };
    expect(frame(speaking).round).toBeCloseTo(0.92);
    expect(frame({ ...speaking, mouth: 0 }).round).toBe(0);
    expect(frame({ ...speaking, reduced: true }).round).toBe(0);
    expect(frame({ ...speaking, speaking: false }).round).toBe(0);
  });

  it("ハイタッチは前に手を出し、正解は飛び上がって着地、ダンスは一周して止まる", () => {
    expect(frame({ action: "highFive" }).touch).toBeGreaterThan(0.8);
    expect(frame({ action: "cheer" }).hop).toBeGreaterThan(0.18);
    expect(frame({ action: "cheer", age: 3 }).hop).toBe(0);
    expect(frame({ action: "dance", age: 1.49 }).twist).toBeGreaterThan(3);
    expect(frame({ action: "dance", age: 4 }).twist).toBe(frame().twist);
  });

  it("動きを減らす設定では回転・ジャンプを省いてポーズだけでこたえる", () => {
    const pose = frame({ action: "dance", reduced: true, age: 1.43, lookX: -1 });
    expect(pose).toMatchObject({ hop: 0, twist: 0, turn: 0, breathe: 0, gaze: 0 });
    expect(pose).toEqual(frame({ action: "dance", reduced: true, age: 0.01 }));
  });

  it("具合が悪いときは静かにうなずき、眠いときはまぶたを下ろす", () => {
    const nod = frame({ action: "nod" });
    expect(nod.nod).toBeGreaterThan(frame().nod);
    expect(nod.hop).toBe(0);
    const sleepy = frame({ action: "sleepy", age: 0.8 });
    expect(sleepy.blink).toBeGreaterThan(0.6);
    expect(sleepy.headTilt).toBeGreaterThan(frame().headTilt);
    expect(frame({ action: "sleepy", age: 4 })).toEqual(frame({ age: 4 }));
  });
});

describe("会話と手元の小物", () => {
  it("絵で試した果物と注文した果物を混同せず、渡したら手からなくす", () => {
    for (const { emoji, singular } of FRUIT_INFO) {
      expect(handItemFor("shop-want", "ask", undefined, { picture: emoji })).toBe(singular);
      expect(handItemFor("shop-want", "correct", undefined, { picture: "🍌", fruit: singular })).toBe(singular);
      expect(handItemFor("shop-how-many", "ask", undefined, { fruit: singular })).toBe(singular);
    }
    expect(handItemFor("shop-here-you-are", "ask")).toBe("tote");
    expect(handItemFor("shop-here-you-are", "correct")).toBeUndefined();
  });

  it("好きな動物を押して動かせる。選んでいない動物を代わりに出さない", () => {
    expect(handItemFor("zoo-like", "ask", undefined, { picture: "🦒" })).toBe("giraffe");
    expect(handItemFor("zoo-like", "correct", undefined, { picture: "🐼" })).toBe("panda");
    expect(handItemFor("zoo-like", "correct", undefined, { picture: "🐋" })).toBeUndefined();
    expect(handItemFor("zoo-like", "done", undefined, { picture: "🦁" })).toBeUndefined();
    expect(handItemFor("directions-left", "ask")).toBe("left");
  });

  it.each([
    ["greeting", "greeting-how-are-you", "I'm sleepy.", "sleepy"],
    ["greeting", "greeting-how-are-you", "I'm sad.", "nod"],
    ["help", "help-sick", "I feel dizzy.", "nod"],
    ["clarify", "clarify-got-it", "Not yet.", "nod"],
  ])("返事に合ったしぐさを選ぶ %s %s %s", (scene, id, line, expected) => {
    expect(exchangeFor(getTalkTurn(scene, id)!, line).reaction).toEqual(expected);
  });

  it.each(["red", "blue"] as const)("色のお願いで %s だけを手渡し、受け取ったら手からなくなる", (color) => {
    const turn = getTalkTurn("borrow", "borrow-color")!;
    const exchange = exchangeFor(turn, color + ", please.");
    expect(exchange.pencilColor).toBe(color);
    expect(handItemFor(turn.id, "ask", color)).toBe("pencils");
    expect(handItemFor(turn.id, "correct", color)).toBe(color + "Pencil");
    expect(handItemFor("borrow-thanks", "ask", color)).toBe(color + "Pencil");
    expect(handItemFor("borrow-thanks", "correct", color)).toBeUndefined();
    expect(handItemFor("borrow-return", "correct", color)).toBe(color + "Pencil");
    expect(handItemFor("borrow-return", "done", color)).toBeUndefined();
  });

  it("注文を訂正するとジュースが水に、折り方を聞くと紙が飛行機に変わる", () => {
    expect(handItemFor("cafe-fix", "ask")).toBe("juice");
    expect(handItemFor("cafe-fix", "correct")).toBe("water");
    expect(handItemFor("clarify-show", "ask")).toBe("paper");
    expect(handItemFor("clarify-show", "correct")).toBe("plane");
    expect(handItemFor("lost-other", "ask")).toBe("blueBag");
    expect(handItemFor("lost-mine", "ask")).toBe("yellowBag");
  });
});
