import { RotateCcw, Star } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ReviewPhrase } from "../useEnglishTalk";
import { ExampleLine, ReviewPanel } from "./ReviewPanel";
import styles from "../englishTalk.module.css";

interface DonePanelProps {
  stars: 1 | 2 | 3;
  score: { firstTry: number; total: number };
  review: readonly ReviewPhrase[];
  tryItJa: string;
  onListen?: (text: string) => void;
  onStop: () => void;
  onRestart: () => void;
  listHref: Route;
}

export function DonePanel({ stars, score, review, tryItJa, onListen, onStop, onRestart, listHref }: DonePanelProps) {
  const practice = review.at(-1)?.practice;
  return (
    <div className={styles.donePanel}>
      <p className={styles.doneTitle}>おはなし できたね！</p>
      <div className={styles.stars} aria-label={`ほし ${stars}こ`}>
        {Array.from({ length: 3 }, (_, index) => (
          <Star key={index} size={40} fill={index < stars ? "#ffc83d" : "none"} color="#f0a500" />
        ))}
      </div>
      <p className={styles.message}>
        さいしょで つたわった ことば　{score.firstTry} / {score.total}
      </p>

      <ReviewPanel phrases={review} onListen={onListen} onStop={onStop} />
      <section className={styles.homePractice} aria-label="おうちで やってみよう">
        <strong>おうちで やってみよう</strong>
        <p>{tryItJa}</p>
        {practice && (
          <details onToggle={(event) => { if (!event.currentTarget.open) onStop(); }}>
            <summary>いいかたの れいを みる</summary>
            <ExampleLine english={practice.exampleEn} japanese={practice.exampleJa} onListen={onListen} />
          </details>
        )}
      </section>

      <div className={styles.answerTools}>
        <button className={styles.saidButton} type="button" onClick={onRestart}>
          <RotateCcw size={20} aria-hidden="true" /> もういちど
        </button>
        <Link className={styles.nextButton} href={listHref}>
          ほかの シーンへ ▶
        </Link>
      </div>
    </div>
  );
}
