import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TALK_SCENES, getTalkTurn } from "@/lib/curriculum/englishTalkScenes";
import { exchangeFor, judgeTalk, toPublicScene } from "@/lib/englishTalk/judge";
import { adaptTurn, detectChosenFruit, FRUIT_IDS } from "@/lib/englishTalk/context";

const find = (id: string) => getTalkTurn(id.split("-")[0], id)!;

describe("日常のやりとり", () => {
  it("どの場面にも短い目標と、英語・日本語の返事があり、開始前に答えや返事を配らない", () => {
    expect(new Set(TALK_SCENES.map((scene) => scene.id)).size).toBe(TALK_SCENES.length);
    expect(new Set(TALK_SCENES.map((scene) => scene.background)).size).toBe(TALK_SCENES.length);
    for (const scene of TALK_SCENES) {
      expect(existsSync(`public${scene.background}`), scene.id).toBe(true);
      const visible = toPublicScene(scene);
      expect(visible).not.toHaveProperty("practice");
      expect(scene.practice.exampleEn).toMatch(/^[a-z][a-z ,'.!?]+$/i);
      expect(scene.practice.exampleJa).not.toMatch(/[一-鿿]/);
      expect(scene.turns.flatMap((turn) => turn.choices)).not.toContain(scene.practice.exampleEn);
      expect(visible.turns.length).toBeGreaterThanOrEqual(3);
      for (const [index, turn] of scene.turns.entries()) {
        const prompt = visible.turns[index];
        expect(prompt.goalJa, turn.id).toBe(turn.goalJa);
        expect(prompt.goalJa, turn.id).toMatch(/^[^a-zA-Z一-鿿]{4,40}$/u);
        expect(prompt).not.toHaveProperty("replyEn");
        expect(prompt).not.toHaveProperty("variants");
        expect(prompt).not.toHaveProperty("reject");
        expect(prompt).not.toHaveProperty("modelAnswer");
        expect(turn.answerHintJa, turn.id).not.toContain(turn.modelAnswer);
        for (const example of [turn, ...(turn.variants ?? [])]) {
          expect(example.replyEn, turn.id).toMatch(/[a-z]/i);
          expect(example.replyJa, turn.id).toMatch(/[ぁ-ん]/);
          expect(example.replyJa, turn.id).not.toMatch(/[一-鿿]/);
          expect(judgeTalk(turn, example.modelAnswer, "voice").correct, `${turn.id}: ${example.modelAnswer}`).toBe(true);
          expect(exchangeFor(turn, example.modelAnswer).modelAnswer, turn.id).toBe(example.modelAnswer);
        }
        expect(judgeTalk(turn, turn.modelAnswer, "repeat").correct, turn.id).toBe(true);
      }
    }
  });

  it.each([
    ["zoo-like", "Koala!", "I like koalas."],
    ["zoo-like", "I like mice.", "I like mice."],
    ["greeting-how-are-you", "I don't feel well.", "I don't feel well."],
    ["greeting-how-are-you", "Not bad.", "I'm OK."],
    ["greeting-how-are-you", "I am not okay.", "I'm not OK."],
    ["clarify-got-it", "I still do not get it.", "Not yet."],
    ["cafe-fix", "Water, please.", "Water, please."],
    ["greeting-how-are-you", "I feel cold.", "I'm cold."],
    ["greeting-how-are-you", "I feel angry.", "I'm angry."],
    ["greeting-age", "I'm ate.", "I'm eight."],
    ["shop-how-many", "Too, please.", "Two, please."],
    ["help-sick", "My tummy hurts.", "My stomach hurts."],
    ["help-sick", "I'm dizzy.", "I feel dizzy."],
  ])("%s で「%s」の意味に合ったお手本を返す", (id, answer, model) => {
    const turn = find(id);
    expect(judgeTalk(turn, answer, "voice").correct).toBe(true);
    expect(exchangeFor(turn, answer).modelAnswer).toBe(model);
  });

  it.each([
    ["play-join", "Can I play with you?", "I play soccer."],
    ["play-turn", "Can I go next?", "Go home."],
    ["play-rest", "No thanks", "Yes, please."],
    ["borrow-pencil", "May I borrow a pencil?", "I have a pencil."],
    ["borrow-return", "Here you go!", "Can I borrow it?"],
    ["clarify-again", "Pardon?", "Thank you."],
    ["clarify-slow", "Can you speak more slowly?", "I'm slow."],
    ["clarify-show", "Show me, please.", "I see you."],
    ["help-ask", "Can you help me?", "I can help you."],
    ["help-sick", "I don't feel well.", "I'm fine."],
    ["cafe-water", "Can I have some water?", "I don't want water."],
    ["cafe-fix", "I asked for water.", "Juice, please."],
    ["cafe-fix", "Water, please.", "I didn't ask for water."],
    ["lost-bag", "I lost my backpack.", "I have my bag."],
    ["lost-mine", "That's mine!", "That's not mine."],
    ["directions-restroom", "Where is the bathroom?", "It's a bathroom."],
    ["shop-here-you-are", "Thanks.", "No thanks."],
    ["school-books", "Three books!", "Not three."],
    ["zoo-like", "I like foxes.", "I don't like foxes."],
  ])("%s で自然な言い換えを認め、意味の違う答えは通さない", (id, yes, no) => {
    expect(judgeTalk(find(id), yes, "voice").correct).toBe(true);
    expect(judgeTalk(find(id), no, "voice").correct).toBe(false);
  });

  it("ことわる答えも声・4択で伝わり、まねするときはお手本に合わせる", () => {
    const soccer = find("park-soccer");
    for (const mode of ["voice", "choice"] as const) {
      expect(judgeTalk(soccer, "No, I don't.", mode).correct).toBe(true);
    }
    expect(judgeTalk(soccer, "No, I don't.", "repeat").correct).toBe(false);
    expect(judgeTalk(soccer, "I like cats.", "voice").correct).toBe(false);
    expect(judgeTalk(find("zoo-big"), "No, it's not big.", "voice").correct).toBe(false);
  });

  it("すべての果物が次の質問に反映され、知らない果物の注文をりんごに変えない", () => {
    for (const fruit of FRUIT_IDS) {
      const detected = detectChosenFruit(fruit)!;
      const answer = `${detected.plural}, please.`;
      expect(judgeTalk(find("shop-want"), answer, "voice").correct).toBe(true);
      expect(detectChosenFruit(answer)?.singular).toBe(fruit);
      expect(adaptTurn(find("shop-how-many"), { fruit }).prompt).toBe(`How many ${detected.plural}?`);
    }
    expect(detectChosenFruit("Pineapples, please.")?.plural).toBe("pineapples");
    expect(adaptTurn(find("shop-how-many"), { fruit: null }).prompt).toBe("How many would you like?");
  });
});
