import type { TalkPhase } from "@/lib/englishTalk/flow";
import { FRUIT_INFO, type FruitId } from "@/lib/englishTalk/context";

export const toyAnimals = { panda: "🐼", giraffe: "🦒", lion: "🦁", elephant: "🐘", puppy: "🐶" } as const;
export type ToyAnimal = keyof typeof toyAnimals;
const plush = Object.keys(toyAnimals) as ToyAnimal[];

export type HandItem = "pencils" | "pencil" | "bluePencil" | "redPencil" | "ball" | "baseball" |
  "books" | "water" | "juice" | "cupcake" | "blueBag" | "yellowBag" | "paper" | "plane" |
  "left" | "restroom" | "tote" | FruitId | ToyAnimal;

/** 進み方・選んだ色に合わせて持ち替える。採点や、子どもの発話の分析には使わない。 */
export function handItemFor(
  turnId: string | undefined, phase: TalkPhase | "welcome", color?: "blue" | "red",
  sample: { fruit?: FruitId | null; picture?: string } = {},
): HandItem | undefined {
  if (phase === "welcome" || phase === "done") return;
  const answered = phase === "correct";
  const pencil = color === "red" ? "redPencil" : color === "blue" ? "bluePencil" : "pencils";
  switch (turnId) {
    case "shop-want":
      return answered ? sample.fruit ?? undefined : FRUIT_INFO.find((f) => f.emoji === sample.picture)?.singular;
    case "shop-how-many": return answered ? "tote" : sample.fruit ?? undefined;
    case "shop-here-you-are": return answered ? undefined : "tote";
    case "zoo-like": return plush.find((animal) => toyAnimals[animal] === sample.picture);
    case "zoo-elephant":
    case "zoo-big": return "elephant";
    case "park-dog": return "puppy";
    case "directions-left": return "left";
    case "directions-sign": return "restroom";
    case "borrow-pencil": return answered ? "pencils" : undefined;
    case "borrow-color": return answered ? pencil : "pencils";
    case "borrow-thanks": return answered ? undefined : pencil;
    case "borrow-return": return answered ? pencil : undefined;
    case "school-pencil": return "pencil";
    case "school-books": return "books";
    case "park-ball-color": return "ball";
    case "play-join":
    case "play-turn": return "baseball";
    case "play-pass": return answered ? undefined : "baseball";
    case "cafe-fix": return answered ? "water" : "juice";
    case "cafe-enough": return "water";
    case "lost-other": return "blueBag";
    case "lost-mine": return "yellowBag";
    case "clarify-again":
    case "clarify-slow": return "paper";
    case "clarify-show": return answered ? "plane" : "paper";
    case "clarify-got-it": return "plane";
  }
}
