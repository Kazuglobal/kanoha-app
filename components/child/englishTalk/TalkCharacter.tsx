"use client";

import { motion, useReducedMotion, type TargetAndTransition } from "framer-motion";
import { KanohaCharacter } from "@/components/child/KanohaCharacter";
import styles from "./englishTalk.module.css";

export type TalkMood = "happy" | "think" | "celebrate";

/** 着せかえた自分のキャラクターも、友だちといっしょに反応する。 */
const MOTION: Record<TalkMood, TargetAndTransition> = {
  happy: {
    y: [0, -8, 0],
    rotate: 0,
    transition: { duration: 2.4, repeat: Infinity, ease: "easeInOut" },
  },
  celebrate: {
    y: [0, -26, 0, -12, 0],
    rotate: [0, -8, 8, 0, 0],
    transition: { duration: 1.1, ease: "easeOut" },
  },
  think: {
    y: 0,
    rotate: [0, -7, -5, -7],
    transition: { duration: 0.8, ease: "easeOut" },
  },
};

export function TalkCharacter({ mood, onTap }: { mood: TalkMood; onTap?: () => void }) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className={styles.characterWalk}
      initial={reducedMotion ? false : { x: -260, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 1.2, ease: "easeOut" }}
      data-testid="talk-character"
      data-pose={mood}
    >
      <motion.div
        key={mood}
        className={styles.characterBody}
        animate={reducedMotion ? undefined : MOTION[mood]}
      >
        {/* よろこぶ・かんがえる の動きはここで付けるので、着せかえの「うごき」は しずか にする */}
        <KanohaCharacter mood={mood} onClick={onTap} intensity="subtle" />
      </motion.div>
      <span className={styles.characterShadow} aria-hidden="true" />
    </motion.div>
  );
}
