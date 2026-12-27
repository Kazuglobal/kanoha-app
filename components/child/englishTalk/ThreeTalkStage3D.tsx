"use client";

import { Hand, Heart, Sparkles, Volume2 } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { TalkVoiceStatus } from "@/lib/audio/talkVoiceMotion";
import type { TalkPhase } from "@/lib/englishTalk/flow";
import type { FruitId } from "@/lib/englishTalk/context";
import type { FriendGrowth } from "@/lib/englishTalk/friendship";
import { getSceneFriendName } from "@/lib/englishTalk/sceneThemes";
import type { TalkMood } from "./TalkCharacter";
import { mountScene, type LiveScene } from "./friend/renderer";
import { handItemFor, type HandItem } from "./friend/handItem";
import type { FriendAction } from "./friend/motion";
import styles from "./englishTalk.module.css";

export interface ThreeTalkStage3DProps {
  sceneId: string;
  turnId?: string;
  turnIndex: number;
  phase: TalkPhase | "welcome";
  mood: TalkMood;
  isListening: boolean;
  checking: boolean;
  voice: TalkVoiceStatus;
  growth: FriendGrowth;
  reaction?: FriendAction;
  reactionId?: number;
  pencilColor?: "blue" | "red";
  fruit?: FruitId | null;
  picture?: string;
  fallbackBackground: string;
  canSpeak: boolean;
  onCharacterTap: () => void;
  studio?: { closeUp: boolean; label: string; item?: HandItem };
}

function touchLabel(phase: ThreeTalkStage3DProps["phase"], canSpeak: boolean) {
  if (phase === "welcome") return "タッチで あいさつ";
  if (phase === "correct") return "ハイタッチ！";
  if (phase === "done") return "いっしょに ダンス";
  return canSpeak ? "ゆっくり きく" : "てを ふる";
}

/** 指でさわる場所と実際の表示に、同じ大きさ・位置の枠を使う。 */
export function ThreeTalkStage3D({
  sceneId, turnId, turnIndex, phase, mood, voice, isListening, checking, fruit, picture,
  growth, pencilColor, fallbackBackground, canSpeak, onCharacterTap, reaction, reactionId, studio,
}: ThreeTalkStage3DProps) {
  const webgl = useRef<HTMLCanvasElement>(null);
  const flat = useRef<HTMLCanvasElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const key = [phase, turnId, mood, growth.total, reactionId].join("-");
  const [cue, setCue] = useState({ key: "", id: 0 });
  const touched = cue.key === key;
  const correct = phase === "correct";
  const done = phase === "done";
  const touch = done ? "dance" : correct ? "highFive" : "wave";
  const resting = phase === "welcome" ? "wave" : done ? "bow" : mood === "celebrate" ? "cheer" : "idle";
  const action = touched && !studio ? touch : reaction ?? resting;
  const animationKey = key + "/" + (touched ? cue.id : 0);
  const listening = (phase === "ask" || phase === "teach") && isListening && !checking && voice !== "playing" && voice !== "loading";
  const item = studio ? studio.item : handItemFor(turnId, phase, pencilColor, { fruit, picture });
  const live: LiveScene = {
    action, key: animationKey, mood, turnIndex, growth, voice, listening, checking, item,
    correct, camera: studio ? (studio.closeUp ? "close" : "full") : undefined,
  };
  const stateRef = useRef(live);
  stateRef.current = live;
  const label = touchLabel(phase, canSpeak);
  const Icon = done ? Sparkles : (phase === "ask" || phase === "teach") && canSpeak ? Volume2 : Hand;
  useEffect(() => {
    if (!webgl.current || !flat.current || !slot.current || /jsdom/i.test(navigator.userAgent)) return;
    return mountScene(sceneId, webgl.current, flat.current, slot.current, stateRef);
  }, [sceneId]);

  return (
    <>
      <div className={styles.threeViewport} data-testid="three-talk-stage"
        style={{ backgroundImage: "url(" + fallbackBackground + ")" }} aria-hidden="true">
        <canvas className={styles.threeCanvas} ref={webgl} />
      </div>
      <button
        type="button"
        className={studio ? styles.friendButton + " " + styles.studioFriend : styles.friendButton}
        data-testid="talk-friend"
        data-voice={voice}
        data-action={action}
        data-listening={listening}
        data-growth={growth.total}
        data-item={item}
        aria-label={getSceneFriendName(sceneId) + " " + (studio?.label ?? label)}
        onClick={() => {
          setCue((prev) => ({ key, id: prev.id + 1 }));
          onCharacterTap();
        }}
      >
        <span className={styles.friendSlot} ref={slot} aria-hidden="true">
          <canvas className={styles.friendFlat} ref={flat} />
          {(voice === "loading" || listening) && (
            <span className={styles.friendStatus} data-waiting={!listening}>
              {listening ? "きいてるよ" : "こえの じゅんび…"}
            </span>
          )}
          {listening && <span className={styles.listeningRing} />}
          {((correct && action === "cheer") || action === "dance" || action === "highFive") && (
            <span key={animationKey} className={styles.heartsBurst}>
              {Array.from({ length: 9 }, (_, i) => {
                const angle = i * Math.PI * 2 / 9;
                const Confetti = i % 2 === 0 ? Heart : Sparkles;
                return <Confetti key={i} size={20} fill="currentColor" style={{
                  "--x": Math.cos(angle) * 363 + "%", "--y": Math.sin(angle) * 367 + "%",
                  animationDelay: (i % 3) * 0.074 + "s",
                } as CSSProperties} />;
              })}
            </span>
          )}
        </span>
        {!studio && <span className={styles.touchTag}>
          <Icon size={16} aria-hidden="true" />{label}
        </span>}
      </button>
    </>
  );
}
