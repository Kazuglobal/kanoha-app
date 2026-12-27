"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as talkSpeech from "@/lib/audio/englishTalkSpeech";
import { soundManager, type SoundSettings } from "@/lib/audio/soundSystem";
import { getTalkVoiceStatus, subscribeTalkVoice } from "@/lib/audio/talkVoiceMotion";
import type { FriendId } from "@/lib/englishTalk/sceneThemes";

const initialStatus = () => "idle" as const;

/** 発話中に状態だけが変わっても、操作の参照は変えない。 */
export function useTalkVoiceStatus() {
  return useSyncExternalStore(subscribeTalkVoice, getTalkVoiceStatus, initialStatus);
}

/**
 * 英会話の読み上げ。親の設定で音を切ってあるとき(enableAudio=false)は、音声 API を一切呼ばない。
 * 返す値は enabled とおともだちが変わらない限り同じ参照。
 */
export function useTalkSpeech(allowed: boolean, friend: FriendId) {
  const [muted, setMuted] = useState(false);
  const enabled = allowed && !muted;
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  useEffect(() => {
    const apply = (settings: SoundSettings) => {
      const off = !settings.bgmEnabled && !settings.seEnabled;
      enabledRef.current = allowed && !off;
      if (off) talkSpeech.stopTalkSpeech();
      setMuted(off);
    };
    const settings = soundManager.getSettings?.();
    if (settings) apply(settings);
    const update = (event: Event) => apply((event as CustomEvent<SoundSettings>).detail);
    window.addEventListener("kanoha-sound-change", update);
    return () => window.removeEventListener("kanoha-sound-change", update);
  }, [allowed]);

  const speakEnglish = useCallback(
    (text: string, mood: talkSpeech.TalkVoiceMood = "happy", speaker = friend) =>
      enabledRef.current ? talkSpeech.speakTalkEnglish(text, mood, speaker) : Promise.resolve(),
    [friend],
  );
  const speakJapanese = useCallback(
    (text: string) => enabledRef.current ? talkSpeech.speakTalkJapanese(text, friend) : Promise.resolve(),
    [friend],
  );
  const speakSlowly = useCallback(
    (text: string, mood: talkSpeech.TalkVoiceMood = "happy") =>
      enabledRef.current ? talkSpeech.speakTalkEnglish(text, mood, friend, true) : Promise.resolve(),
    [friend],
  );
  const preload = useCallback((prompts: readonly string[]) => {
    if (enabledRef.current) talkSpeech.preloadTalkSceneSpeech?.(prompts, friend);
  }, [friend]);
  const stop = useCallback(() => talkSpeech.stopTalkSpeech(), []);

  return useMemo(
    () => ({ enabled, speakEnglish, speakJapanese, speakSlowly, preload, stop }),
    [enabled, speakEnglish, speakJapanese, speakSlowly, preload, stop],
  );
}
