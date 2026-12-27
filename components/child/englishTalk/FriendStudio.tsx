"use client";

import { Backpack, Hand, Heart, Moon, Music2, Smile, Turtle, Volume2, VolumeX, X, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FriendGrowth } from "@/lib/englishTalk/friendship";
import { friendGreeting, getSceneTheme, type FriendId } from "@/lib/englishTalk/sceneThemes";
import { studioToys, studioTrays, toyLabel, toyStyle, type StudioToy } from "./friend/studioToys";
import { ThreeTalkStage3D } from "./ThreeTalkStage3D";
import { useTalkSpeech, useTalkVoiceStatus } from "./useTalkSpeech";
import styles from "./friendStudio.module.css";

const friends = [
  { scene: "greeting", name: "ふわり" }, { scene: "park", name: "リク" },
  { scene: "school", name: "ミア" }, { scene: "shop", name: "ひなた" },
] as const;

const moves = [
  { id: "wave", icon: Hand, ja: "あいさつ", phrase: "" },
  { id: "cheer", icon: Smile, ja: "うれしい", phrase: "Happy." },
  { id: "sleepy", icon: Moon, ja: "ねむい", phrase: "Sleepy." },
  { id: "highFive", icon: Heart, ja: "ハイタッチ", phrase: "High five!" },
  { id: "dance", icon: Music2, ja: "ダンス", phrase: "One, two, three! Let's dance!" },
] as const;

type Choice = { move: (typeof moves)[number]; toy?: StudioToy } | { move: null; toy: StudioToy };

interface StudioProps {
  growth: FriendGrowth;
  enableAudio: boolean;
  initialFriend?: FriendId;
  onClose: () => void;
}

/** ここでは好きなだけ動かして聞き返せる。マイクも学習記録の更新も使わない。 */
export default function FriendStudio({ growth, enableAudio, initialFriend, onClose }: StudioProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [who, setWho] = useState(() => Math.max(0, friends.findIndex((f) => getSceneTheme(f.scene).friend === initialFriend)));
  const [closeUp, setCloseUp] = useState(false);
  const [outing, setOuting] = useState(false);
  const [muted, setMuted] = useState(false);
  const [bag, setBag] = useState(false);
  const [cue, setCue] = useState<Choice & { id: number }>({ move: moves[0], id: 0 });
  const home = friends[who].scene;
  const alternate = home === "greeting" ? "zoo" : home === "shop" ? "cafe" : undefined;
  const scene = outing && alternate ? alternate : home;
  const { friend, friendName } = getSceneTheme(scene);
  const voice = useTalkVoiceStatus();
  const { enabled, speakEnglish, speakSlowly, stop } = useTalkSpeech(enableAudio, friend);
  const words = (choice: Choice) => choice.move
    ? choice.move.phrase || friendGreeting(friend)
    : studioToys[choice.toy].en;
  const zoomLabel = closeUp ? "ぜんしん" : "ちかくで";
  const Zoom = closeUp ? ZoomOut : ZoomIn;
  const canSpeak = enabled && !muted;

  useEffect(() => {
    const node = dialog.current!;
    if (typeof node.showModal === "function") node.showModal();
    else node.open = true;
    return () => {
      stop();
      node.close?.();
    };
  }, [stop]);

  function resetHands() {
    stop();
    setCue((last) => ({ move: moves[0], id: last.id + 1 }));
  }

  function play(choice: Choice, slow = false) {
    setCue((last) => ({ ...choice, id: last.id + 1 }));
    if (!canSpeak) return;
    const action = choice.move?.id;
    if (slow) void speakSlowly(words(choice));
    else void speakEnglish(words(choice), action === "dance" || action === "cheer" ? "celebrate" : "happy");
  }

  function choose(index: number, trip = false) {
    resetHands();
    setWho(index);
    setOuting(trip);
  }

  function dismiss() {
    dialog.current?.close?.();
    onClose();
  }

  return (
    <dialog className={styles.studio} ref={dialog} onCancel={dismiss} aria-label="おともだちと あそぼう"
      onClick={(e) => { if (e.target === e.currentTarget) dismiss(); }}>
      <div className={styles.inner}>
        <div className={styles.head}>
          <span className={styles.level}><Heart size={18} fill="currentColor" />{growth.total}こ<span>Lv.{growth.level}</span></span>
          <div className={styles.tools}>
            {enabled && <button type="button" aria-label={muted ? "こえを だす" : "こえを けす"}
              onClick={() => { stop(); setMuted(!muted); }}>
              {muted ? <VolumeX size={22} /> : <Volume2 size={22} />}
            </button>}
            <button type="button" onClick={dismiss}><X size={20} /> とじる</button>
          </div>
        </div>
        <div className={styles.chooser} role="group" aria-label="おともだちを えらぶ">
          {friends.map(({ scene, name }, index) => (
            <button key={scene} type="button" aria-pressed={index === who} onClick={() => choose(index)}>{name}</button>
          ))}
        </div>
        <div className={styles.stage} data-testid="friend-studio-stage">
          <ThreeTalkStage3D
            sceneId={scene} turnIndex={cue.move ? moves.indexOf(cue.move) : 1} phase="welcome" mood={cue.move?.id === "cheer" ? "celebrate" : "happy"}
            reaction={cue.move?.id ?? "show"} reactionId={cue.id} growth={growth} isListening={false} checking={false} voice={voice}
            studio={{ closeUp, item: cue.toy, label: "もういちど" }} canSpeak={canSpeak}
            fallbackBackground={"/scenes/" + scene + ".svg"}
            onCharacterTap={() => play(cue)}
          />
          <button type="button" className={styles.bag} onClick={() => setBag(!bag)} aria-controls="studio-actions">
            {bag ? <Hand size={19} /> : <Backpack size={19} />} {bag ? "うごき" : "もちもの"}
          </button>
          <button type="button" className={styles.zoom} aria-label={zoomLabel + " みる"} onClick={() => setCloseUp(!closeUp)}>
            <Zoom size={19} /> {zoomLabel}
          </button>
          {alternate && <button type="button" className={styles.trip} onClick={() => choose(who, !outing)}>
            {outing ? "もどる" : alternate === "zoo" ? "どうぶつえんへ" : "カフェへ"}
          </button>}
          <span className={styles.hint}>よこに なぞると くるっ！</span>
        </div>
        <div className={styles.speech}>
          <p aria-live="polite" lang="en">{words(cue)}</p>
          {canSpeak && <button type="button" onClick={() => play(cue, true)}><Turtle size={19} />ゆっくり</button>}
        </div>
        {voice === "unavailable" && canSpeak && <p role="status">こえが でなかったよ。もういちど タッチしてね。</p>}
        <div id="studio-actions" className={styles.moves} data-tray={bag} role="group"
          aria-label={friendName + (bag ? "の もちもの" : "の うごき")}>
          {bag ? <>
            {studioTrays[scene].map((toy) => (
              <button key={toy} type="button" aria-label={studioToys[toy].ja} aria-pressed={cue.toy === toy} onClick={() => play({ move: null, toy })}>
                <span aria-hidden="true" className={styles.toy} style={toyStyle(toy)} />
                <span className={styles.toyName}>{toyLabel(toy).map((part) => <span key={part}>{part}</span>)}</span>
              </button>
            ))}
            <button type="button" onClick={resetHands} disabled={!cue.toy}>
              <Backpack size={24} />しまう
            </button>
          </> : moves.map((move) => (
            <button key={move.id} type="button" aria-pressed={move === cue.move}
              onClick={() => play({ move, toy: cue.toy })}>
              <move.icon size={23} strokeWidth={2.5} />{move.ja}
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
