"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { soundManager } from "@/lib/audio/soundSystem";
import { newRunId, postCheck, postTalkComplete, type CheckOutcome, type CheckResult } from "@/lib/englishTalk/checkClient";
import { adaptTurn, type ChosenFruit } from "@/lib/englishTalk/context";
import { earnFriendHeart, friendGrowth, getFriendHearts } from "@/lib/englishTalk/friendship";
import { getSceneTheme } from "@/lib/englishTalk/sceneThemes";
import {
  answerTalk,
  currentTurnId,
  markHelp,
  nextTalk,
  repeatTalk,
  startTalk,
  talkOutcomes,
  talkStarsOf,
  type TalkState,
} from "@/lib/englishTalk/flow";
import {
  buildCorrectiveFeedbackEn,
  detectChosenFruit,
  isDontKnowAnswer,
  type PublicTalkScene,
  type PublicTalkTurn,
} from "@/lib/englishTalk/judge";
import { recordEnglishTalkSceneClear } from "@/lib/englishTalk/progressStore";
import { applyServerReward, recordCorrectAnswer } from "@/lib/rewards/rewardStore";
import type { TalkMood } from "./TalkCharacter";
import { TALK_FAILURE_MESSAGES, TALK_MESSAGES, TALK_PRAISE } from "./talkMessages";
import { useTalkSpeech, useTalkVoiceStatus } from "./useTalkSpeech";

export interface TalkTeach {
  feedbackEn: string;
  modelAnswer: string;
  modelAnswerJa: string;
}

/** その場で練習した教材だけを見直す。子どもの声や書き起こしは含めない。 */
export interface ReviewPhrase {
  turnId: string;
  prompt: string;
  promptJa: string;
  goalJa: string;
  modelAnswer: string;
  modelAnswerJa: string;
  replyEn?: string;
  replyJa?: string;
  pencilColor?: "red" | "blue";
  reaction?: "nod" | "sleepy";
  replyVisual?: string;
  quantity?: number;
  practice?: CheckResult["practice"];
}

function reviewPhrase(target: PublicTalkTurn, result: CheckResult): ReviewPhrase | undefined {
  const { modelAnswer, modelAnswerJa, replyEn, replyJa } = result.exchange ?? {
    modelAnswer: result.modelAnswer, modelAnswerJa: result.modelAnswerJa, replyEn: undefined, replyJa: undefined,
  };
  if (!modelAnswer || !modelAnswerJa) return undefined;
  const { id: turnId, prompt, promptJa, goalJa } = target;
  return {
    turnId, prompt, promptJa, goalJa, modelAnswer, modelAnswerJa, replyEn, replyJa,
    pencilColor: result.exchange?.pencilColor, practice: result.practice,
    reaction: result.exchange?.reaction, replyVisual: result.exchange?.replyVisual, quantity: result.exchange?.quantity,
  };
}

export interface UseEnglishTalkOptions {
  /** 親の設定。false なら読み上げの音声 API を呼ばない */
  enableAudio?: boolean;
  /** 親の設定。false なら声では答えられず、4択だけで答える(4択で答えてもヘルプにしない) */
  enableVoiceAnswer?: boolean;
}

const praiseWord = () => TALK_PRAISE[Math.floor(Math.random() * TALK_PRAISE.length)];

/** 「いえたよ！」を続けて(ダブルタップで)押しても、1回ぶんだけ数える間隔(ミリ秒)。 */
const SELF_REPORT_GAP_MS = 350;

/**
 * 英会話れんしゅうの状態と操作。
 * - 声(en-US)で対話する。ログイン中の子はマイクが自動、デモはタップした1回だけ聞く
 * - 「I don't know」「わからない」と言ったら日本語にして教える(ヘルプ)
 * - まちがえたらすぐ英語で正しいフィードバックを返し、まねして言ってもらう
 * - 次の問いは「つぎへ」をタップしたときだけ読む(CLAUDE.md: 音声は手動再生)。ほめ・おしえは答えへの返事なので自動
 * - 1回目の正解でごほうびメーターを進め、終わったら ★(ヘルプ・おてほんで下がる)を記録する
 */
export function useEnglishTalk(scene: PublicTalkScene, childId?: string, options: UseEnglishTalkOptions = {}) {
  const speech = useTalkSpeech(options.enableAudio !== false, getSceneTheme(scene.id).friend);
  const voiceStatus = useTalkVoiceStatus();
  const turnIds = useMemo(() => scene.turns.map(({ id }) => id), [scene]);
  const [state, setState] = useState<TalkState>(() => startTalk(turnIds));
  const [started, setStarted] = useState(false);
  const [teach, setTeach] = useState<TalkTeach | null>(null);
  const [review, setReview] = useState<readonly ReviewPhrase[]>([]);
  const [showJapanese, setShowJapanese] = useState(false);
  const [lastHeard, setLastHeard] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [hearts, setHearts] = useState(0);
  const [earned, setEarned] = useState(0);
  const growth = useMemo(() => friendGrowth(hearts), [hearts]);
  const heartsRef = useRef(0);
  useEffect(() => {
    heartsRef.current = getFriendHearts(childId);
    setHearts(heartsRef.current);
  }, [childId]);
  const [mood, setMood] = useState<TalkMood>("happy");
  const [checking, setChecking] = useState(false);
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const [chosenFruit, setChosenFruit] = useState<ChosenFruit | null>(null);
  // ログイン中は自動で聞く(今までどおり)。デモは、ボタンを押した1回の発話だけ聞く。
  const listenMode = childId ? "auto" : "tap";
  const [autoMic, setAutoMic] = useState(listenMode === "auto");
  /** このまねして言うで、合わなかった回数(2回で「いえたよ！」でも進められる。使えるようになったら、終わるまで出したまま) */
  const [repeatMisses, setRepeatMisses] = useState(0);
  /** 変わるとマイクを入れなおす(自動モードで、答えのあとに もう一度聞き始めるため) */
  const [micKey, setMicKey] = useState(0);
  const restartMic = useCallback(() => setMicKey((key) => key + 1), []);
  // 声のこたえが親の設定でオフ・マイクが使えないときは、4択が「ふつうの答え方」なのでヘルプにしない
  const choicesForced = options.enableVoiceAnswer === false || voiceUnavailable;

  // 遅れて届いた声や、続けて押されたボタンでも、いまの状態で判断するための参照(commit で即座に合わせる)
  const stateRef = useRef(state);
  const checkingRef = useRef(false);
  const repeatingRef = useRef(false);
  const lastSelfReportRef = useRef(0);
  /** 「もういちど」でやり直す・画面を離れるたびに増やす。待っているあいだに変わったら、古い答え合わせの結果は捨てる。 */
  const runRef = useRef(0);
  const chosenFruitRef = useRef<ChosenFruit | null>(null);
  const choicesForcedRef = useRef(choicesForced);
  stateRef.current = state;
  chosenFruitRef.current = chosenFruit;
  choicesForcedRef.current = choicesForced;

  const commit = useCallback((next: TalkState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const activeTurnId = currentTurnId(state);
  const rawTurn: PublicTalkTurn | undefined = scene.turns.find(({ id }) => id === activeTurnId);
  const fruitId = chosenFruit?.singular ?? null;
  const turn = useMemo(() => (rawTurn ? adaptTurn(rawTurn, { fruit: fruitId }) : undefined), [rawTurn, fruitId]);
  const turnRef = useRef(turn);
  turnRef.current = turn;
  const turnIndex = useMemo(() => {
    const index = scene.turns.findIndex(({ id }) => id === activeTurnId);
    return index >= 0 ? index : 0;
  }, [activeTurnId, scene.turns]);

  // 画面を離れたら、読み上げを止め、待っている答え合わせの結果(音・読み上げ)も出さない
  const stopSpeech = speech.stop;
  useEffect(
    () => () => {
      runRef.current += 1;
      stopSpeech();
    },
    [stopSpeech],
  );

  // 最後のターンに答えた時点で ★ が決まる(「つぎへ」を押さずに離れても記録が残るよう、ここで記録する)。
  // ログイン中は サーバーにも 1 回の挑戦につき 1 回だけ送る(通信の失敗の送りなおしは postTalkComplete の中。
  // 挑戦ごとの ID を付けるので、サーバーは同じ挑戦を二重に数えない)
  const isLastStep = state.phase === "correct" && nextTalk(state).phase === "done";
  const clearSentRef = useRef(false);
  const runIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (state.phase !== "done" && !isLastStep) return;
    if (clearSentRef.current) return;
    clearSentRef.current = true;
    recordEnglishTalkSceneClear(scene.id, talkStarsOf(state), childId);
    if (!childId) return;
    runIdRef.current ??= newRunId();
    void postTalkComplete({ childId, sceneId: scene.id, runId: runIdRef.current, outcomes: talkOutcomes(state) });
  }, [childId, isLastStep, scene.id, state]);

  const sayPrompt = useCallback(
    (target: PublicTalkTurn | undefined = turnRef.current) => {
      if (target) void speech.speakEnglish(target.prompt);
    },
    [speech],
  );

  const begin = useCallback(() => {
    setStarted(true);
    setLastHeard(null);
    // 注文で質問が変わるときは、選んでいない果物の音声を作らない。
    speech.preload(scene.turns.filter(({ id }) => id !== "shop-how-many").map(({ prompt }) => prompt));
    sayPrompt();
  }, [sayPrompt, scene.turns, speech]);

  /** 「つぎへ」: 次の問いへ進み、その問いを読む(タップが読み上げのきっかけ)。連打しても1回だけ進む。 */
  const next = useCallback(() => {
    const following = nextTalk(stateRef.current);
    if (following === stateRef.current) return;
    commit(following);
    const nextRaw = scene.turns.find(({ id }) => id === currentTurnId(following));
    const nextFruit = chosenFruitRef.current?.singular ?? null;
    setTeach(null);
    setRepeatMisses(0);
    setShowJapanese(false);
    setLastHeard(null);
    setMood("happy");
    setMessage(null);
    if (following.phase === "ask" && nextRaw) sayPrompt(adaptTurn(nextRaw, { fruit: nextFruit }));
    else speech.stop();
  }, [commit, sayPrompt, scene.turns, speech]);

  /** 4択を開いた・4択で答えた = ヘルプ(★が少し下がる)。4択しか使えないときは、ふつうの答え方なので数えない。 */
  const noteHelp = useCallback(() => {
    if (!choicesForcedRef.current) commit(markHelp(stateRef.current));
  }, [commit]);

  /** ヘルプ: 日本語で問いとヒントを出して読む。不正解にはしない(★が少し下がる)。 */
  const askInJapanese = useCallback(() => {
    const target = turnRef.current;
    if (!target) return;
    commit(markHelp(stateRef.current));
    setShowJapanese(true);
    setMood("think");
    setMessage(null);
    void speech.speakJapanese(`${target.promptJa} ${target.answerHintJa}`);
  }, [commit, speech]);

  const showFailure = useCallback(
    (outcome: Extract<CheckOutcome, { ok: false }>) => {
      setMessage(TALK_FAILURE_MESSAGES[outcome.reason]);
      restartMic();
    },
    [restartMic],
  );

  const handleCorrect = useCallback(
    async (target: PublicTalkTurn, spoken: string, result: CheckResult, wasFirstTry: boolean) => {
      if (target.id === "shop-want") {
        const detected = detectChosenFruit(spoken);
        chosenFruitRef.current = detected;
        setChosenFruit(detected);
      }
      // サーバーの判定で正解したときだけ。おさらいの正解も歓迎し、
      // おてほんの反復・自己申告・再生・ハイタッチはここを通さない。
      heartsRef.current = earnFriendHeart(childId, heartsRef.current);
      setHearts(heartsRef.current);
      setEarned((count) => count + 1);
      if (wasFirstTry) {
        // ログイン中はサーバーが数えた分だけを表示へ反映する。端末だけで数えるのは未ログイン(デモ)のとき。
        if (childId) applyServerReward(result.reward);
        else recordCorrectAnswer();
      }
      const gentle = !!result.exchange?.reaction;
      setMood(gentle ? "happy" : "celebrate");
      setMessage(gentle ? "ちゃんと つたわったよ。" : result.feedback ?? TALK_MESSAGES.praise);
      if (speech.enabled && !gentle) soundManager.playCorrect();
      await speech.speakEnglish(result.exchange?.replyEn ?? praiseWord(), gentle ? "think" : "celebrate");
    },
    [childId, speech],
  );

  const handleWrong = useCallback(
    (target: PublicTalkTurn, result: CheckResult) => {
      if (speech.enabled) soundManager.playWrong();
      setMood("think");
      const modelAnswer = result.modelAnswer ?? "";
      const feedbackEn = buildCorrectiveFeedbackEn(modelAnswer, result.feedbackEn);
      const info: TalkTeach = { feedbackEn, modelAnswer, modelAnswerJa: result.modelAnswerJa ?? "" };
      setTeach(info);
      setRepeatMisses(0);
      if (target.id === "shop-want") {
        const exampleFruit = detectChosenFruit(modelAnswer);
        chosenFruitRef.current = exampleFruit;
        setChosenFruit(exampleFruit);
      }
      setMessage(null);
      void speech.speakEnglish(feedbackEn, "think");
    },
    [speech],
  );

  /** 声・文字・4択のこたえを答え合わせする。 */
  const answer = useCallback(
    async (text: string, mode: "voice" | "choice" = "voice") => {
      const target = turnRef.current;
      const before = stateRef.current;
      if (!target || checkingRef.current || before.phase !== "ask" || target.id !== currentTurnId(before)) return;
      const spoken = text.trim();
      if (!spoken) return;

      setLastHeard(mode === "voice" && target.id !== "greeting-name" ? spoken : null);
      // 「I don't know」「わからない」と言ったら日本語にして教える(不正解にはしない)
      if (mode === "voice" && !target.practiceHelp && isDontKnowAnswer(spoken)) {
        askInJapanese();
        return;
      }
      if (mode === "choice") noteHelp();

      // 1回目でできたかは、答え合わせの前の状態で決める(ごほうびの対象かどうかをサーバーへ申告する。ヘルプを使っても1回目)
      const wasFirstTry = !before.isRetry && !before.missed.includes(target.id);
      const run = runRef.current;
      checkingRef.current = true;
      setChecking(true);
      const outcome = await postCheck({
        sceneId: scene.id,
        turnId: target.id,
        answer: spoken,
        mode,
        ...(childId ? { childId } : {}),
        firstTry: wasFirstTry,
        includeExchange: true,
        ...(target.id === "shop-how-many" ? { context: { fruit: chosenFruitRef.current?.singular ?? null } } : {}),
      });
      if (runRef.current !== run) return; // やり直したあとに届いた古い結果(フラグは restart が戻している)
      checkingRef.current = false;
      setChecking(false);

      // 待っているあいだに次の問いへ移っていたら、古い結果は使わない
      const now = stateRef.current;
      if (now.phase !== "ask" || currentTurnId(now) !== target.id) return;
      if (!outcome.ok) return showFailure(outcome);
      if (outcome.data.isDontKnow) return askInJapanese();
      if (outcome.data.needsEnglish || outcome.data.unclear) {
        // まちがいにはしない。もう一度言えるように、マイクを入れなおす
        setMood("think");
        setMessage(outcome.data.unclear ? TALK_MESSAGES.unclear : TALK_MESSAGES.needsEnglish);
        restartMic();
        return;
      }

      const phrase = reviewPhrase(target, outcome.data);
      if (phrase) {
        setReview((list) => list.some((item) => item.turnId === phrase.turnId)
          ? list.map((item) => item.turnId === phrase.turnId ? phrase : item)
          : [...list, phrase]);
      }
      commit(answerTalk(now, outcome.data.correct));
      if (outcome.data.correct) await handleCorrect(target, spoken, outcome.data, wasFirstTry);
      else handleWrong(target, outcome.data);
    },
    [askInJapanese, childId, commit, handleCorrect, handleWrong, noteHelp, restartMic, scene.id, showFailure],
  );

  /** まねして言う。text=null は「いえたよ！」(声が使えないときの自己申告)。処理中の2回目は無視する。 */
  const repeat = useCallback(
    async (text: string | null) => {
      const target = turnRef.current;
      if (!target || stateRef.current.phase !== "teach" || repeatingRef.current) return;
      if (text === null) {
        // 判定をとおらない自己申告は、続けて2回押されても1回ぶんだけ数える
        const now = Date.now();
        if (now - lastSelfReportRef.current < SELF_REPORT_GAP_MS) return;
        lastSelfReportRef.current = now;
      } else {
        const spoken = text.trim();
        setLastHeard(target.id === "greeting-name" ? null : spoken);
        if (!target.practiceHelp && isDontKnowAnswer(spoken)) {
          if (teach?.modelAnswerJa) {
            void speech.speakJapanese(`${teach.modelAnswerJa} 「${teach.modelAnswer}」って まねして いってみよう`);
          }
          return;
        }
      }

      const run = runRef.current;
      repeatingRef.current = true;
      try {
        const outcome =
          text === null
            ? null
            : await postCheck({ sceneId: scene.id, turnId: target.id, answer: text.trim(), mode: "repeat" });
        if (runRef.current !== run || stateRef.current.phase !== "teach") return;
        if (outcome && !outcome.ok) return showFailure(outcome);
        if (outcome?.data.isDontKnow) {
          if (teach) void speech.speakJapanese(teach.modelAnswerJa);
          restartMic();
          return;
        }
        if (outcome && !outcome.data.correct) {
          const retry = teach?.modelAnswer
            ? `Almost! Try saying: ${teach.modelAnswer}`
            : "Almost! Try saying it again.";
          setMessage(retry);
          setRepeatMisses((count) => count + 1);
          restartMic();
          void speech.speakEnglish(retry, "think");
          return;
        }
        const line = review.find((item) => item.turnId === target.id);
        const gentle = !!line?.reaction;
        if (speech.enabled && !gentle) soundManager.playCorrect();
        const repeated = repeatTalk(stateRef.current, true);
        commit(repeated);
        restartMic();
        setMood(gentle ? "happy" : "celebrate");
        setMessage(gentle ? "ちゃんと つたわったよ。" : TALK_MESSAGES.repeatDone);
        if (repeated.phase === "correct" && line?.replyEn) void speech.speakEnglish(line.replyEn, gentle ? "think" : "celebrate");
      } finally {
        if (runRef.current === run) repeatingRef.current = false;
      }
    },
    [commit, restartMic, review, scene.id, showFailure, speech, teach],
  );

  const restart = useCallback(() => {
    speech.stop();
    clearSentRef.current = false;
    runIdRef.current = null;
    runRef.current += 1;
    checkingRef.current = false;
    repeatingRef.current = false;
    setChecking(false);
    chosenFruitRef.current = null;
    setChosenFruit(null);
    commit(startTalk(turnIds));
    setTeach(null);
    setReview([]);
    setEarned(0);
    setRepeatMisses(0);
    setShowJapanese(false);
    setLastHeard(null);
    setMood("happy");
    setMessage(null);
    setStarted(false);
  }, [commit, speech, turnIds]);

  return {
    state,
    turn,
    turnIndex,
    totalTurns: scene.turns.length,
    started,
    teach,
    review,
    exchange: state.phase === "correct" ? review.find((item) => item.turnId === activeTurnId) : undefined,
    showJapanese,
    lastHeard,
    message,
    mood,
    checking,
    growth,
    earned,
    speaking: voiceStatus === "loading" || voiceStatus === "playing",
    voiceStatus,
    audioEnabled: speech.enabled,
    speakEnglish: speech.speakEnglish,
    speakSlowly: speech.speakSlowly,
    stopSpeech: speech.stop,
    listenMode,
    /** マイクを自動で入れるか(デモは常に false) */
    autoMic,
    setAutoMic: (enabled: boolean) => setAutoMic(listenMode === "auto" && enabled),
    voiceUnavailable,
    markVoiceUnavailable: () => setVoiceUnavailable(true),
    /** 4択しか使えない(親の設定でオフ・マイクが使えない) */
    choicesForced,
    /** マイク部品の key。変わると入れなおす(答えのあとに もう一度聞き始める) */
    micKey,
    repeatMisses,
    /** いまの答えが最後。つぎへ のかわりに「おわる」を出す */
    isLastStep,
    fruitId,
    begin,
    sayPrompt: () => sayPrompt(),
    askInJapanese,
    hideJapanese: () => {
      speech.stop();
      setShowJapanese(false);
      setMood("happy");
    },
    noteHelp,
    answer,
    repeat,
    next,
    restart,
  };
}
