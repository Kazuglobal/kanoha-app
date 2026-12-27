import { classifyUtterance } from "./normalize";

/**
 * 場面の途中で変わる文脈(おみせで子どもが選んだ くだもの)。クライアントとサーバーの両方が同じ形を使う。
 * サーバーはクライアントが言う文脈を信じず、決まった ID の中のものだけ受け取る(FRUIT_IDS)。
 */

/** 注文・こたえの例・次の問いで同じくだものを使う。 */
export const FRUIT_INFO = [
  { singular: "apple", plural: "apples", labelJa: "りんご", emoji: "🍎" },
  { singular: "banana", plural: "bananas", labelJa: "バナナ", emoji: "🍌" },
  { singular: "orange", plural: "oranges", labelJa: "オレンジ", emoji: "🍊" },
  { singular: "melon", plural: "melons", labelJa: "メロン", emoji: "🍈" },
  { singular: "grape", plural: "grapes", labelJa: "ぶどう", emoji: "🍇" },
  { singular: "strawberry", plural: "strawberries", labelJa: "いちご", emoji: "🍓" },
  { singular: "peach", plural: "peaches", labelJa: "もも", emoji: "🍑" },
  { singular: "pineapple", plural: "pineapples", labelJa: "パイナップル", emoji: "🍍" },
  { singular: "lemon", plural: "lemons", labelJa: "レモン", emoji: "🍋" },
  { singular: "cherry", plural: "cherries", labelJa: "さくらんぼ", emoji: "🍒" },
  { singular: "pear", plural: "pears", labelJa: "なし", emoji: "🍐" },
  { singular: "kiwi", plural: "kiwis", labelJa: "キウイ", emoji: "🥝" },
  { singular: "watermelon", plural: "watermelons", labelJa: "すいか", emoji: "🍉" },
  { singular: "mango", plural: "mangoes", labelJa: "マンゴー", emoji: "🥭" },
] as const;

export type ChosenFruit = (typeof FRUIT_INFO)[number];
export type FruitId = ChosenFruit["singular"];
export const FRUIT_IDS = FRUIT_INFO.map((fruit) => fruit.singular) as [FruitId, ...FruitId[]];

export interface TalkContext {
  readonly fruit?: FruitId | null;
}

/** おみせの1ターン目で子どもが選んだ果物を見つけ、2ターン目の「How many ...?」を自然な文脈にする。 */
export const detectChosenFruit = (answer: string): ChosenFruit | null => {
  const { tokens } = classifyUtterance(answer);
  const words = tokens.map((word) => word === "mangos" ? "mangoes" : word);
  return (
    FRUIT_INFO.find((fruit) => words.includes(fruit.singular) || words.includes(fruit.plural)) ??
    FRUIT_INFO.find((fruit) => answer.includes(fruit.labelJa)) ?? null
  );
};

interface AdaptableTurn {
  readonly id: string;
  readonly prompt: string;
  readonly promptJa: string;
  readonly visual?: string;
}

/** 選んだ果物に合わせて、おみせの2ターン目の問い(英語・日本語・絵)を差し替える。元のターンは書きかえない。 */
export function adaptTurn<T extends AdaptableTurn>(turn: T, context: TalkContext | undefined): T {
  if (turn.id !== "shop-how-many") return turn;
  // 辞書にない果物が AI 判定で通ったときは、勝手にりんごにしない。
  if (context?.fruit === null) {
    return { ...turn, prompt: "How many would you like?", promptJa: "いくつ ほしいですか？", visual: "🛍️" };
  }
  const fruit = FRUIT_INFO.find(({ singular }) => singular === context?.fruit);
  if (!fruit || fruit.singular === "apple") return turn;
  return {
    ...turn,
    prompt: `How many ${fruit.plural}?`,
    promptJa: `${fruit.labelJa}は いくつ ほしいですか？`,
    visual: `${fruit.emoji}${fruit.emoji}${fruit.emoji}`,
  };
}
