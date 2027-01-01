"use client";

import { MoveHorizontal } from "lucide-react";
import type { Route } from "next";
import { useEffect, useRef, useState } from "react";
import { talkScore, talkStarsOf } from "@/lib/englishTalk/flow";
import type { PublicTalkScene } from "@/lib/englishTalk/judge";
import { friendGreeting, getSceneTheme } from "@/lib/englishTalk/sceneThemes";
import type { TalkSettings } from "@/lib/englishTalk/talkSettings";
import { setCelebrationsDeferred } from "@/lib/rewards/celebrationGate";
import { AnswerPanel } from "./panels/AnswerPanel";
import { PictureWords } from "./panels/PictureWords";
import type { FriendAction } from "./friend/motion";
import { DonePanel } from "./panels/DonePanel";
import { ExampleLine } from "./panels/ReviewPanel";
import { SpeechBubble } from "./panels/SpeechBubble";
import { StartPanel } from "./panels/StartPanel";
import { TeachPanel } from "./panels/TeachPanel";
import { FriendshipMeter } from "./FriendshipMeter";
import { TalkCharacter } from "./TalkCharacter";
import { ThreeTalkStage3D } from "./ThreeTalkStage3D";
import { useEnglishTalk } from "./useEnglishTalk";
import styles from "./englishTalk.module.css";

/**
 * Three.js 3D 英会話ステージ:
 * - 各場面が 3D 空間として現れ、キャラクターと対面してやり取りをする
 * - 4択で選ぶのではなく、声で直接お話しする(困ったときはヒントの選択肢・日本語も使える)
 * - 「I don't know」や「わからない」と言ったら日本語にして教えてくれる
 * - 間違っていたらすぐ英語で正しい言い方を教えてくれる
 * - 次の問いは「つぎへ」をタップしたときだけ読む
 */
export function EnglishTalkStage({
  scene,
  childId,
  settings,
}: {
  scene: PublicTalkScene;
  childId?: string;
  settings?: TalkSettings;
}) {
  const talk = useEnglishTalk(scene, childId, {
    enableAudio: settings?.enableAudio,
    enableVoiceAnswer: settings?.enableVoiceAnswer,
  });
  const { state, turn } = talk;
  const [isListening, setIsListening] = useState(false);
  const [preview, setPreview] = useState<{ turn: string; action: FriendAction; id: number; picture: string }>();
  const sceneRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const { friendName, friend } = getSceneTheme(scene.id);
  const hello = friendGreeting(friend);
  const micEnabled = settings?.enableVoiceAnswer !== false;
  const buttonsOnly = !micEnabled || talk.voiceUnavailable;
  const onAutoMicChange = talk.listenMode === "auto" ? talk.setAutoMic : undefined;

  const listHref = (childId ? `/child/english-talk?childId=${childId}` : "/child/english-talk") as Route;
  const running = talk.started && state.phase !== "done";

  // 会話の返事やマイクをお祝いでさえぎらず、最後の返事を聞いたあとにまとめて見せる。
  useEffect(() => {
    if (!running) return;
    setCelebrationsDeferred(true);
    return () => setCelebrationsDeferred(false);
  }, [running]);

  useEffect(() => {
    if (!talk.started) return;
    // クリアしたら、長いおさらいの上にいるおともだちと、ダンスのボタンを先に見せる。
    const readPanel = state.phase === "teach" || (talk.showJapanese && state.phase === "ask");
    const target = readPanel ? panelRef.current : sceneRef.current;
    target?.scrollIntoView?.({ block: state.phase === "done" ? "start" : "nearest" });
  }, [talk.started, state.phase, talk.showJapanese]);
  const listen = talk.audioEnabled ? (text: string) => void talk.speakEnglish(text) : undefined;
  const feedback = state.phase === "teach" ? talk.teach?.feedbackEn : undefined;
  const bubbleText = feedback ?? talk.exchange?.replyEn ?? turn?.prompt;
  const replayMood = feedback || talk.exchange?.reaction ? "think" : talk.exchange ? "celebrate" : "happy";
  const replay = listen && bubbleText ? () => void talk.speakEnglish(bubbleText, replayMood) : undefined;
  const status = talk.voiceStatus;
  const justEarned = state.phase === "correct" && state.repeatCount === 0;
  const pictureKey = (turn?.id ?? "") + (state.isRetry ? "-retry" : "");
  const exploring = running && state.phase === "ask" && preview?.turn === pictureKey ? preview : undefined;
  const onFriendTap = () => {
    if (!talk.started) listen?.(hello);
    else if (state.phase === "done") listen?.("One, two, three! Let's dance!");
    else if (state.phase === "correct") void talk.speakEnglish("High five!", "celebrate");
    else if (bubbleText) void talk.speakSlowly(bubbleText, replayMood);
  };

  return (
    <div className={styles.stageWrap}>
      <section ref={sceneRef} className={`${styles.scene} ${state.phase === "done" ? styles.finishedScene : ""}`} aria-label={`${scene.title}の 3Dシーン`}>
        <ThreeTalkStage3D
          sceneId={scene.id}
          turnId={turn?.id}
          turnIndex={talk.turnIndex}
          phase={talk.started ? state.phase : "welcome"}
          mood={talk.mood}
          isListening={isListening}
          checking={talk.checking}
          voice={status}
          growth={talk.growth}
          reaction={talk.exchange?.reaction ?? exploring?.action}
          reactionId={exploring?.id}
          picture={talk.exchange?.replyVisual ?? exploring?.picture}
          fruit={talk.fruitId}
          pencilColor={talk.review.find((line) => line.pencilColor)?.pencilColor}
          canSpeak={talk.audioEnabled}
          fallbackBackground={scene.background}
          onCharacterTap={onFriendTap}
        />

        <div className={styles.stageMainCharacterSpot}>
          <TalkCharacter mood={talk.mood} onTap={talk.started ? replay : talk.begin} />
        </div>

        <div className={styles.sceneHeaderRow}>
          <div className={styles.sceneTitleGroup}>
            <h1 className={styles.sceneTitle}>
              <span aria-hidden="true">{scene.emoji}</span> {scene.title}
              <small lang="en">{scene.titleEn}</small>
            </h1>
            <span className={styles.friendNameBadge} data-testid="scene-friend-badge" data-speaking={status === "playing"}>
              {status === "playing" ? (
                <span className={styles.soundWaves} aria-hidden="true"><span /><span /><span /></span>
              ) : <span aria-hidden="true">🤝</span>} {friendName}
            </span>
          </div>
          {running && (
            <div className={styles.turnStepBadge}>
              {state.isRetry ? "おさらい" : `${talk.turnIndex + 1} / ${talk.totalTurns}`}
            </div>
          )}
        </div>

        <div className={styles.sceneRight}>
          {!running && (
            <div className={styles.bubble}>
              <p className={styles.bubbleEnglish} lang="en">{talk.started ? "One, two, three! Let's dance!" : hello}</p>
              <p className={styles.bubbleJapanese}>{talk.started
                ? (talk.earned ? "ハート " + talk.earned + "こ！ ありがとう！" : "たのしかったね！")
                : "タッチして みてね！"}</p>
              {!talk.started && <p className={styles.dragHint}>
                <MoveHorizontal size={18} aria-hidden="true" /> よこに なぞると くるっ！
              </p>}
            </div>
          )}
          {running && turn && (
            <SpeechBubble
              prompt={talk.exchange?.replyEn ?? turn.prompt}
              promptJa={talk.exchange?.replyJa ?? null}
              feedbackEn={feedback ?? null}
              isRetry={state.isRetry && state.phase === "ask"}
              onListen={replay}
            />
          )}
          {turn && running && (
            <PictureWords
              key={pictureKey}
              turn={turn}
              fruit={talk.fruitId}
              exchange={talk.exchange}
              canExplore={state.phase === "ask"}
              disabled={talk.checking}
              hasAudio={talk.audioEnabled}
              onExplore={(word, action, picture) => {
                setPreview((prior) => ({ turn: pictureKey, action, picture, id: (prior?.id ?? 0) + 1 }));
                listen?.(word);
              }}
            />
          )}
        </div>
      </section>

      <section className={styles.panel} ref={panelRef}>
        <FriendshipMeter growth={talk.growth} justEarned={justEarned} />
        {status === "unavailable" && talk.audioEnabled && (
          <p className={styles.voiceGuideSub} role="status">こえが でなかったよ。タッチすると もういちど ためせるよ。</p>
        )}
        {!talk.started ? (
          <StartPanel
            description={scene.description}
            firstGoal={scene.turns[0]?.goalJa}
            friendName={friendName}
            micEnabled={micEnabled}
            autoListen={talk.listenMode === "auto"}
            onStart={talk.begin}
          />
        ) : state.phase === "done" ? (
          <DonePanel
            stars={talkStarsOf(state)}
            score={talkScore(state)}
            review={talk.review}
            tryItJa={scene.tryItJa}
            onListen={listen}
            onStop={talk.stopSpeech}
            onRestart={() => {
              setPreview(undefined);
              talk.restart();
            }}
            listHref={listHref}
          />
        ) : (
          <>
            <div className={styles.answerHeader}>
              {state.phase === "ask" && turn && (
                <p className={styles.goalText} aria-live="polite">{turn.goalJa}</p>
              )}
              {talk.lastHeard && (
                <span className={styles.heardBadge} data-testid="heard-utterance">
                  🗣️ きこえた こえ「{talk.lastHeard}」
                </span>
              )}
              {state.phase !== "correct" && !buttonsOnly && talk.listenMode === "auto" && (
                <button
                  className={styles.japaneseButton}
                  type="button"
                  style={{ fontSize: "0.85rem", padding: "0.35rem 0.75rem" }}
                  onClick={() => talk.setAutoMic(!talk.autoMic)}
                  aria-pressed={talk.autoMic}
                >
                  {talk.autoMic ? "🎤 じどうマイク: ON" : "✋ じどうマイク: OFF"}
                </button>
              )}
            </div>

            {talk.checking && (
              <p className={styles.message} role="status" data-testid="talk-checking">
                こたえを うけとったよ！ かくにんしているよ
              </p>
            )}
            {!talk.checking && talk.message && (
              <p className={styles.message} role="status" data-testid="talk-feedback-message">
                {talk.message}
              </p>
            )}

            {state.phase === "ask" && turn && (
              <AnswerPanel
                key={turn.id}
                sceneId={scene.id}
                turnId={turn.id}
                fruit={talk.fruitId}
                choices={turn.choices}
                japanese={talk.showJapanese ? turn : null}
                disabled={talk.checking}
                characterSpeaking={talk.speaking}
                micEnabled={micEnabled}
                voiceFailed={talk.voiceUnavailable}
                autoMic={talk.autoMic}
                micKey={talk.micKey}
                onAutoMicChange={onAutoMicChange}
                onChoicesOpen={talk.noteHelp}
                onVoiceUnavailable={talk.markVoiceUnavailable}
                onListeningChange={setIsListening}
                onInterruptSpeech={talk.stopSpeech}
                onAnswer={(text, mode) => void talk.answer(text, mode)}
                onListen={listen}
                onJapanese={talk.showJapanese ? talk.hideJapanese : talk.askInJapanese}
              />
            )}

            {state.phase === "teach" && talk.teach && (
              <TeachPanel
                sceneId={scene.id}
                turnId={turn?.id}
                fruit={talk.fruitId}
                teach={talk.teach}
                repeatCount={state.repeatCount}
                characterSpeaking={talk.speaking}
                micEnabled={micEnabled}
                voiceFailed={talk.voiceUnavailable}
                repeatMisses={talk.repeatMisses}
                micKey={talk.micKey}
                audioEnabled={talk.audioEnabled}
                autoMic={talk.autoMic}
                onAutoMicChange={onAutoMicChange}
                onVoiceUnavailable={talk.markVoiceUnavailable}
                onListeningChange={setIsListening}
                onInterruptSpeech={talk.stopSpeech}
                onListenModel={() => void talk.speakEnglish(talk.teach?.modelAnswer ?? "", "think")}
                onRepeat={(text) => void talk.repeat(text)}
              />
            )}

            {state.phase === "correct" && (
              <div className={styles.answerTools}>
                {talk.exchange && (
                  <div className={styles.myLine}>
                    <span className={styles.exampleLabel}>いいかたの れい</span>
                    <ExampleLine english={talk.exchange.modelAnswer} japanese={talk.exchange.modelAnswerJa} onListen={listen} />
                  </div>
                )}
                <button className={styles.nextButton} type="button" onClick={talk.next}>
                  {talk.isLastStep ? "おわる ▶" : "つぎへ ▶"}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
