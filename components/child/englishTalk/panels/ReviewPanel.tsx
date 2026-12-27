import { ChevronLeft, ChevronRight, Eye, EyeOff, Volume2 } from "lucide-react";
import { useState } from "react";
import type { ReviewPhrase } from "../useEnglishTalk";
import styles from "../englishTalk.module.css";

interface LineProps {
  english: string;
  japanese?: string;
  onListen?: (text: string) => void;
}

export function ExampleLine({ english, japanese, onListen }: LineProps) {
  return (
    <div className={styles.reviewItem}>
      <div className={styles.reviewText}>
        <p className={styles.reviewEnglish} lang="en">{english}</p>
        {japanese && <p className={styles.reviewJapanese}>{japanese}</p>}
      </div>
      {onListen && (
        <button
          type="button"
          className={styles.playLine}
          onClick={() => onListen(english)}
          aria-label={`${english} を きく`}
        >
          <Volume2 size={22} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

interface ReviewProps {
  phrases: readonly ReviewPhrase[];
  onListen?: (text: string) => void;
  onStop: () => void;
}

/** こたえをかくすと、次のことばでも、例文を見ずに思い出して練習できる。 */
export function ReviewPanel({ phrases, onListen, onStop }: ReviewProps) {
  const [index, setIndex] = useState(0);
  const [show, setShow] = useState(true);
  const phrase = phrases[index];
  if (!phrase) return null;
  const move = (step: number) => {
    onStop();
    setIndex((current) => (current + step + phrases.length) % phrases.length);
  };

  return (
    <section className={styles.reviewBox} aria-label="きょう れんしゅうした ことば">
      <div className={styles.reviewHeader}>
        <h2 className={styles.reviewTitle}>きょう れんしゅうした ことば</h2>
        {phrases.length > 1 && (
          <div className={styles.reviewNav}>
            <button type="button" aria-label="まえの ことば" onClick={() => move(-1)}>
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <span>{index + 1} / {phrases.length}</span>
            <button type="button" aria-label="つぎの ことば" onClick={() => move(1)}>
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <div className={styles.conversation} aria-live="polite">
        <ExampleLine english={phrase.prompt} japanese={phrase.promptJa} onListen={onListen} />
        <div className={styles.myLine}>
          <p className={styles.goalText}>{phrase.goalJa}</p>
          {show && <ExampleLine english={phrase.modelAnswer} japanese={phrase.modelAnswerJa} onListen={onListen} />}
        </div>
        {show && phrase.replyEn && (
          <ExampleLine english={phrase.replyEn} japanese={phrase.replyJa} onListen={onListen} />
        )}
      </div>
      <button
        className={styles.coverAnswer}
        type="button"
        aria-expanded={show}
        onClick={() => { onStop(); setShow(!show); }}
      >
        {show ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
        {show ? "おてほんを かくす" : "おてほんを みる"}
      </button>
    </section>
  );
}
