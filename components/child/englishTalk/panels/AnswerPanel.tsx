"use client";

import { HelpCircle, Languages, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { RealtimeTalkMic } from "../RealtimeTalkMic";
import styles from "../englishTalk.module.css";

interface AnswerPanelProps {
  sceneId: string;
  turnId: string;
  /** おみせで選んだ くだもの(問いが変わっているとき。聞き取りの文脈) */
  fruit: string | null;
  choices: readonly string[];
  japanese: { promptJa: string; answerHintJa: string } | null;
  disabled: boolean;
  characterSpeaking: boolean;
  /** 親の設定で声のこたえがオンか。オフならマイクを出さず、4択だけにする */
  micEnabled: boolean;
  /** マイクが使えないとわかったか。そのときはマイクは残したまま、4択をはじめから出す */
  voiceFailed: boolean;
  autoMic: boolean;
  /** 変わるとマイクを入れなおす(日本語だけ・聞き取れなかった・通信の失敗のあとに、もう一度聞き始める) */
  micKey: number;
  /** デモ(タップ式)では渡さない */
  onAutoMicChange?: (enabled: boolean) => void;
  /** 4択を開いたとき(答えが見えるので、ヘルプとして数える) */
  onChoicesOpen: () => void;
  onVoiceUnavailable: () => void;
  onListeningChange: (listening: boolean) => void;
  onInterruptSpeech: () => void;
  onAnswer: (text: string, mode: "voice" | "choice") => void;
  onListen?: (text: string) => void;
  onJapanese: () => void;
}

/** 答える場面: 声(マイク)と、ヘルプ(日本語・4択)。文字を打ち込む欄はない(英語は書かせない)。 */
export function AnswerPanel({
  sceneId,
  turnId,
  fruit,
  choices,
  japanese,
  disabled,
  characterSpeaking,
  micEnabled,
  voiceFailed,
  autoMic,
  micKey,
  onAutoMicChange,
  onChoicesOpen,
  onVoiceUnavailable,
  onListeningChange,
  onInterruptSpeech,
  onAnswer,
  onListen,
  onJapanese,
}: AnswerPanelProps) {
  const [showChoices, setShowChoices] = useState(false);
  const choicesForced = !micEnabled || voiceFailed;
  const choicesVisible = showChoices || choicesForced;
  const choicesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (choicesVisible) choicesRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [choicesVisible]);

  return (
    <div className={styles.answerPanel}>
      {japanese && (
        <div className={styles.bubbleHint} role="status">
          <p>{japanese.promptJa}</p>
          <p>💡 {japanese.answerHintJa}</p>
        </div>
      )}
      {micEnabled && (
        <RealtimeTalkMic
          key={micKey}
          sceneId={sceneId}
          turnId={turnId}
          fruit={fruit}
          disabled={disabled}
          characterSpeaking={characterSpeaking}
          autoListen={autoMic}
          onAutoListenChange={onAutoMicChange}
          onUnavailable={onVoiceUnavailable}
          onListeningChange={onListeningChange}
          onInterruptSpeech={onInterruptSpeech}
          onUtterance={(text) => onAnswer(text, "voice")}
        />
      )}

      <div className={styles.answerTools}>
        <button className={styles.japaneseButton} type="button" onClick={onJapanese} disabled={disabled} aria-expanded={!!japanese}>
          <Languages size={20} aria-hidden="true" /> {japanese ? "にほんごを とじる" : "にほんごに して"}
        </button>
        {!choicesForced && (
          <button
            className={styles.listenButton}
            type="button"
            onClick={() => {
              if (!showChoices) onChoicesOpen();
              setShowChoices(!showChoices);
            }}
            disabled={disabled}
            aria-expanded={showChoices}
            aria-label={showChoices ? "こたえの ヒントを とじる" : "こたえの ヒント（えらんで こたえる）"}
          >
            <HelpCircle size={20} aria-hidden="true" />{" "}
            {showChoices ? "ヒントを とじる" : "えらんで こたえる"}
          </button>
        )}
      </div>

      {choicesVisible && (
        <div ref={choicesRef} className={styles.choices} role="group" aria-label="こたえの ヒント せんたくし">
          {choices.map((choice) => (
            <div key={choice} className={styles.choiceRow}>
              <button
                type="button"
                className={styles.choice}
                disabled={disabled}
                lang="en"
                onClick={() => onAnswer(choice, "choice")}
              >
                {choice}
              </button>
              {onListen && (
                <button
                  className={styles.choicePlay}
                  type="button"
                  disabled={disabled}
                  aria-label={`${choice} を きく`}
                  onClick={() => onListen(choice)}
                >
                  <Volume2 size={21} aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
