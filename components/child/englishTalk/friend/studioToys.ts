import type { HandItem } from "./handItem";

/** 並びは同じ3Dモデルで描いたボタン用の絵 (talk-toys.webp) と共有する。 */
export const studioToys = {
  puppy: { ja: "こいぬ", en: "A puppy." },
  yellowBag: { ja: "きいろのかばん", en: "A yellow bag." },
  books: { ja: "ほん", en: "Books." },
  water: { ja: "みず", en: "Water." },
  baseball: { ja: "やきゅうのたま", en: "A baseball." },
  ball: { ja: "あかいボール", en: "A red ball." },
  plane: { ja: "かみひこうき", en: "A paper airplane." },
  redPencil: { ja: "あかえんぴつ", en: "A red pencil." },
  bluePencil: { ja: "あおえんぴつ", en: "A blue pencil." },
  elephant: { ja: "ぞう", en: "An elephant." },
  panda: { ja: "パンダ", en: "A panda." },
  giraffe: { ja: "キリン", en: "A giraffe." },
  lion: { ja: "ライオン", en: "A lion." },
  apple: { ja: "りんご", en: "An apple." },
  banana: { ja: "バナナ", en: "A banana." },
  orange: { ja: "オレンジ", en: "An orange." },
  strawberry: { ja: "いちご", en: "A strawberry." },
  cupcake: { ja: "カップケーキ", en: "A cupcake." },
  juice: { ja: "ジュース", en: "Juice." },
  grape: { ja: "ぶどう", en: "Grapes." },
} as const satisfies Partial<Record<HandItem, { ja: string; en: string }>>;

export type StudioToy = keyof typeof studioToys;

export const studioTrays = {
  greeting: ["puppy", "yellowBag", "books", "water"],
  park: ["ball", "baseball", "plane", "puppy"],
  school: ["redPencil", "bluePencil", "books", "plane"],
  shop: ["apple", "banana", "orange", "strawberry"],
  cafe: ["juice", "cupcake", "water", "grape"],
  zoo: ["elephant", "panda", "giraffe", "lion"],
} as const satisfies Record<string, readonly StudioToy[]>;

const breaks: Partial<Record<StudioToy, number>> = {
  redPencil: 2, bluePencil: 2, baseball: 5, plane: 2, cupcake: 3, ball: 3, yellowBag: 4,
};
export function toyLabel(toy: StudioToy) {
  const text = studioToys[toy].ja;
  const split = breaks[toy];
  return split ? [text.slice(0, split), text.slice(split)] : [text];
}

const order = Object.keys(studioToys);
export function toyStyle(toy: StudioToy) {
  const i = order.indexOf(toy);
  return {
    backgroundImage: "url(/scenes/talk-toys.webp)",
    backgroundPosition: (i % 5) * 25 + "% " + Math.floor(i / 5) * 100 / 3 + "%",
    backgroundSize: "500% 400%",
    backgroundRepeat: "no-repeat",
  };
}
