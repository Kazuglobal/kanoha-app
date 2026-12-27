import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import FriendStudio from "@/components/child/englishTalk/FriendStudio";
import { friendGrowth } from "@/lib/englishTalk/friendship";
import { studioTrays, studioToys } from "@/components/child/englishTalk/friend/studioToys";
import * as speech from "@/lib/audio/englishTalkSpeech";

vi.mock("@/lib/audio/englishTalkSpeech", () => ({
  speakTalkEnglish: vi.fn(), stopTalkSpeech: vi.fn(),
}));
vi.mock("@/lib/audio/soundSystem", () => ({
  soundManager: { getSettings: () => ({ bgmEnabled: false, seEnabled: true }) },
}));

function play(enableAudio = true) {
  render(<FriendStudio growth={friendGrowth(6)} enableAudio={enableAudio} initialFriend="mia" onClose={vi.fn()} />);
  const user = userEvent.setup();
  const room = within(screen.getByRole("dialog"));
  const tap = (name: string) => user.click(room.getByRole("button", { name }));
  return { tap, friend: room.getByTestId("talk-friend"), room };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("おともだちの もちもの", () => {
  it("絵と名前と3Dの小物が1対1で対応し、6つの場所に4つずつ並ぶ", () => {
    const items = Object.values(studioTrays).flat();
    expect(Object.keys(studioTrays)).toHaveLength(6);
    for (const tray of Object.values(studioTrays)) expect(new Set(tray).size).toBe(4);
    expect(new Set(items)).toEqual(new Set(Object.keys(studioToys)));
    expect(Object.keys(studioToys)).toHaveLength(20);
    for (const { ja, en } of Object.values(studioToys)) {
      expect(ja).not.toMatch(/[一-龯]/);
      expect(en).toMatch(/^[a-z ]+\.$/i);
    }
  });

  it("タッチしたものを見せて読み上げる。ゆっくり、ダンス、しまう、場面変更もハートに影響しない", async () => {
    const { tap, friend } = play();
    await tap("もちもの");
    expect(speech.speakTalkEnglish).not.toHaveBeenCalled();
    await tap("あかえんぴつ");
    expect(friend).toHaveAttribute("data-item", "redPencil");
    expect(friend).toHaveAttribute("data-action", "show");
    expect(speech.speakTalkEnglish).toHaveBeenLastCalledWith("A red pencil.", "happy", "mia");
    await tap("ゆっくり");
    expect(speech.speakTalkEnglish).toHaveBeenLastCalledWith("A red pencil.", "happy", "mia", true);
    await tap("うごき");
    await tap("ダンス");
    expect(friend).toHaveAttribute("data-item", "redPencil");
    expect(friend).toHaveAttribute("data-action", "dance");
    await tap("もちもの");
    await tap("しまう");
    expect(friend).not.toHaveAttribute("data-item");
    await tap("ほん");
    await tap("ふわり");
    expect(friend).not.toHaveAttribute("data-item");
    await tap("どうぶつえんへ");
    await tap("パンダ");
    expect(friend).toHaveAttribute("data-item", "panda");
    expect(speech.speakTalkEnglish).toHaveBeenLastCalledWith("A panda.", "happy", "fuwari");
    expect(friend).toHaveAttribute("data-growth", "6");
  });

  it("おとがオフでも持ち替えと表示はできる。声の呼び出しはしない", async () => {
    const { tap, friend, room } = play(false);
    await tap("ひなた");
    await tap("カフェへ");
    await tap("もちもの");
    await tap("カップケーキ");
    expect(room.getByText("A cupcake.")).toBeVisible();
    expect(friend).toHaveAttribute("data-item", "cupcake");
    await userEvent.click(friend);
    expect(speech.speakTalkEnglish).not.toHaveBeenCalled();
    expect(room.queryByRole("button", { name: "ゆっくり" })).toBeNull();
  });
});
