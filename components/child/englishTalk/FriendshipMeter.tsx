"use client";

import { Crown, Flower2, Heart, Ribbon, Sparkles, Feather, Hand, Volume2, Rotate3d } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { getLipRoundness, getMouthOpening, getTalkVoiceStatus } from "@/lib/audio/talkVoiceMotion";
import {
  friendGrowth, getFriendHearts, HEARTS_PER_LEVEL, type FriendGrowth,
} from "@/lib/englishTalk/friendship";
import { friendGreeting, getSceneTheme, type FriendId } from "@/lib/englishTalk/sceneThemes";
import type { Portraits } from "./friend/portraits";
import { paintFriend } from "./friend/fallback";
import { friendPose } from "./friend/motion";
import { useTalkSpeech, useTalkVoiceStatus } from "./useTalkSpeech";
import styles from "./friendship.module.css";

function Gift({ name }: { name: string }) {
  const Icon = name === "おはな" ? Flower2 : name === "リボン" ? Ribbon :
    name === "はね" ? Feather : name === "おうかん" ? Crown : Sparkles;
  return <span className={styles.gift}><Icon aria-hidden="true" size={18} />{name}</span>;
}

export function FriendshipMeter({ growth, justEarned = false }: { growth: FriendGrowth; justEarned?: boolean }) {
  const gift = justEarned && growth.gained;
  const filled = gift ? HEARTS_PER_LEVEL : growth.hearts;
  return (
    <div className={styles.meter} data-testid="friendship-meter" aria-live="polite" aria-atomic="true">
      <span>なかよし Lv.{growth.level}</span>
      <span className={styles.hearts} role="img" aria-label={"ハート " + growth.total + "こ"}>
        {Array.from({ length: HEARTS_PER_LEVEL }, (_, index) => (
          <Heart key={index} aria-hidden="true" size={19} fill="currentColor" data-full={index < filled}
            className={justEarned && index === filled - 1 ? styles.newHeart : undefined} />
        ))}
      </span>
      {justEarned && <span className={styles.plus}>+1</span>}
      <span className={styles.note}>
        {gift ? <><Gift name={gift} />が ついたよ！</> : <>あと{growth.remaining}こで <Gift name={growth.next} /></>}
      </span>
    </div>
  );
}

const friends = ["greeting", "park", "school", "shop"].map(getSceneTheme);
const FriendStudio = lazy(() => import("./FriendStudio"));

/** まず軽い表示で操作を受け付け、裏で4人分の小さな描画領域をまとめて準備する。 */
function usePortraits() {
  const [portraits, setPortraits] = useState<Portraits>();
  useEffect(() => {
    if (typeof WebGL2RenderingContext === "undefined") return;
    let active = true;
    let view: Portraits;
    void import("./friend/portraits").then(({ createPortraits }) => {
      if (!active) return;
      view = createPortraits();
      setPortraits(view);
    }).catch(() => { /* 3Dを準備できない端末ではそのまま2Dで動かす。 */ });
    return () => {
      active = false;
      view?.dispose();
    };
  }, []);
  return portraits;
}

function FriendPortrait({ friend, wave, growth, portraits }: {
  friend: FriendId;
  wave: number;
  growth: FriendGrowth;
  portraits: Portraits;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (typeof CanvasRenderingContext2D === "undefined") return;
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = performance.now();
    let frame = 0, last = -Infinity;
    function draw(now: number) {
      if (!ctx) return;
      if (now - last < 31) {
        frame = requestAnimationFrame(draw);
        return;
      }
      last = now;
      const age = (now - start) / 1000;
      const voice = getTalkVoiceStatus();
      const speaking = !!wave && voice === "playing";
      const pose = friendPose({
        action: wave ? "wave" : "idle", age, time: age, turnIndex: 0, mood: "happy",
        speaking, listening: false, thinking: false, mouth: getMouthOpening(), round: getLipRoundness(),
        lookX: 0, lookY: 0, reduced: motion.matches,
      });
      if (!portraits?.draw(ctx, friend, pose, growth)) {
        paintFriend(ctx, friend, ctx.canvas.width / 2.5, pose, growth, undefined, true);
        ctx.canvas.dataset.view = "flat";
      }
      if (wave && !motion.matches && (age < 1.7 || speaking || voice === "loading")) {
        frame = requestAnimationFrame(draw);
      }
    }
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [friend, wave, growth, portraits]);
  return <canvas ref={ref} width={156} height={156} aria-hidden="true" />;
}

/** 一覧に戻ったときも、この子のつづきから。 */
export function SceneListFriendship({ childId, enableAudio }: { childId?: string; enableAudio: boolean }) {
  const portraits = usePortraits();
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const growth = useMemo(() => friendGrowth(count), [count]);
  const [hello, setHello] = useState<{ friend: FriendId; wave: number }>();
  const { speakEnglish, stop } = useTalkSpeech(enableAudio, "fuwari");
  const voice = useTalkVoiceStatus();
  useEffect(() => () => stop(), [stop]);
  useEffect(() => {
    const read = () => setCount(getFriendHearts(childId));
    read();
    window.addEventListener("pageshow", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("pageshow", read);
      window.removeEventListener("storage", read);
    };
  }, [childId]);
  return (
    <div className={styles.listMeter}>
      <div className={styles.greetings}>
        <div className={styles.friends}>
          {friends.map(({ friend, friendName, skyMiddle }) => (
            <button type="button" key={friend} aria-label={friendName + "に あいさつ"}
              data-active={hello?.friend === friend} style={{ backgroundColor: skyMiddle }}
              onClick={() => {
                setHello((last) => ({ friend, wave: (last?.wave ?? 0) + 1 }));
                void speakEnglish(friendGreeting(friend), "happy", friend);
              }}>
              <FriendPortrait portraits={portraits} friend={friend} growth={growth} wave={!open && hello?.friend === friend ? hello.wave : 0} />
              {friendName.replace(/ちゃん|くん$/, "")}
            </button>
          ))}
        </div>
        <span role="status" className={styles.hello}>
          {!open && hello && voice === "playing" ? <Volume2 aria-hidden size={18} /> : <Hand aria-hidden size={17} />}
          {hello ? <span lang="en">{friendGreeting(hello.friend)}</span> : "タッチで あいさつ！"}
        </span>
      </div>
      <div className={styles.listGoal}>
        <FriendshipMeter growth={growth} />
        <p>せいかいで ハートが 1こ。4こで かざりが かんせい！</p>
        <button ref={launcher} type="button" className={styles.openStudio} aria-haspopup="dialog" onClick={() => {
          stop();
          setOpen(true);
        }}>
          <Rotate3d size={20} aria-hidden="true" /> おおきく みて あそぶ
        </button>
      </div>
      {open && <Suspense fallback={<span role="status">おともだちを よんでるよ…</span>}>
        <FriendStudio enableAudio={enableAudio} growth={growth} initialFriend={hello?.friend} onClose={() => {
          setOpen(false);
          launcher.current?.focus();
        }} />
      </Suspense>}
    </div>
  );
}
