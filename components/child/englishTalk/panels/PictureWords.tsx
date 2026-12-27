"use client";

import { Hand, Volume2 } from "lucide-react";
import { useState } from "react";
import { FRUIT_INFO } from "@/lib/englishTalk/context";
import type { FriendAction } from "../friend/motion";
import { toyStyle, type StudioToy } from "../friend/studioToys";
import type { ReviewPhrase } from "../useEnglishTalk";
import styles from "../englishTalk.module.css";

type PictureWord = { picture: string; ja: string; en: string; action: FriendAction; toy?: StudioToy };

// どれを選んでもよい会話で、声に出す前に単語の音を確かめられる。タッチは解答にしない。
const pictures: Record<string, readonly PictureWord[]> = {
  "greeting-how-are-you": [
    { picture: "🙂", ja: "げんき", en: "Fine", action: "wave" },
    { picture: "😴", ja: "ねむい", en: "Sleepy", action: "sleepy" },
    { picture: "😆", ja: "うれしい", en: "Happy", action: "cheer" },
  ],
  "borrow-color": [
    { picture: "🔴", ja: "あか", en: "Red", action: "showRed", toy: "redPencil" },
    { picture: "🔵", ja: "あお", en: "Blue", action: "showBlue", toy: "bluePencil" },
  ],
  "shop-want": (["apple", "banana", "orange"] as const).map((toy) => {
    const { emoji, labelJa, plural } = FRUIT_INFO.find((fruit) => fruit.singular === toy)!;
    return { picture: emoji, ja: labelJa, en: plural[0].toUpperCase() + plural.slice(1), action: "show", toy };
  }),
  "zoo-like": [
    { picture: "🐼", ja: "パンダ", en: "Pandas", action: "show", toy: "panda" },
    { picture: "🦁", ja: "ライオン", en: "Lions", action: "show", toy: "lion" },
    { picture: "🦒", ja: "キリン", en: "Giraffes", action: "show", toy: "giraffe" },
  ],
};

function pictureAfterReply(line: ReviewPhrase, fruitId: string | null) {
  if (line.pencilColor) return line.pencilColor === "red" ? "🔴" : "🔵";
  if (line.quantity) {
    const fruit = FRUIT_INFO.find((item) => item.singular === fruitId);
    if (fruit && line.quantity <= 3) return fruit.emoji.repeat(line.quantity);
    return (fruit?.emoji ?? "🛍️") + " × " + line.quantity;
  }
  if (line.turnId === "clarify-show") return "✈️";
  if (line.turnId === "play-pass") return "⚾";
  return line.replyVisual;
}

interface PictureProps {
  turn: { id: string; visual?: string };
  fruit: string | null;
  exchange?: ReviewPhrase;
  canExplore: boolean;
  disabled?: boolean;
  hasAudio: boolean;
  onExplore: (word: string, action: FriendAction, picture: string) => void;
}

export function PictureWords({ turn, fruit, exchange, canExplore, disabled, hasAudio, onExplore }: PictureProps) {
  const [word, setWord] = useState<string>();
  const options = pictures[turn.id];
  if (!options || !canExplore || exchange) {
    const visual = (exchange && pictureAfterReply(exchange, fruit)) ?? turn.visual;
    return visual ? <div className={styles.visual} key={visual} aria-hidden="true">{visual}</div> : null;
  }
  const Icon = hasAudio ? Volume2 : Hand;
  return (
    <div className={styles.pictureWords} role="group" aria-label="えを タッチして ことばを おぼえよう">
      <div>
        {options.map(({ picture, ja, en, action, toy }) => (
          <button key={en} type="button" disabled={disabled} aria-label={ja + " の えいご"} data-picked={word === en}
            onClick={() => {
              setWord(en);
              onExplore(en + ".", action, picture);
            }}>
            {toy ? <span aria-hidden="true" className={styles.wordToy} style={toyStyle(toy)} />
              : <span aria-hidden="true">{picture}</span>}
          </button>
        ))}
      </div>
      <span role="status">
        <Icon aria-hidden size={16} />
        {word ? <span lang="en">{word}</span> : hasAudio ? "えを おして きく" : "えを タッチ"}
      </span>
    </div>
  );
}
