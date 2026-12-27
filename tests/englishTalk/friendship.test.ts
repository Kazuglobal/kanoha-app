import { beforeEach, describe, expect, it, vi } from "vitest";
import { friendGrowth, getFriendHearts, earnFriendHeart } from "@/lib/englishTalk/friendship";

beforeEach(() => {
  localStorage.clear();
});

describe("おはなしの なかよしハート", () => {
  it("最初の4問でも1つずつ花が育ち、4問ごとに飾りが増える", () => {
    expect(friendGrowth(0)).toMatchObject({ level: 1, hearts: 0, remaining: 4, flower: 0, next: "おはな" });
    for (const count of [1, 2, 3]) {
      expect(friendGrowth(count)).toMatchObject({ flower: count, remaining: 4 - count, gained: null });
    }
    expect(friendGrowth(4)).toMatchObject({ level: 2, gained: "おはな", next: "リボン", remaining: 4 });
    expect(friendGrowth(8)).toMatchObject({ ribbonScale: 1, gained: "リボン" });
    expect(friendGrowth(12)).toMatchObject({ wingScale: 1, gained: "はね" });
    expect(friendGrowth(16)).toMatchObject({ crownScale: 1, gained: "おうかん" });
    expect(friendGrowth(20).color).not.toBe(friendGrowth(16).color);
    expect(friendGrowth(52).level).toBe(14);
  });

  it("48問どこで正解しても直前の姿と違い、4問ごとに成長が一段落する", () => {
    for (let n = 1; n <= 48; n++) {
      const before = friendGrowth(n - 1);
      const after = friendGrowth(n);
      if (n <= 16) {
        const part = (["flower", "ribbonScale", "wingScale", "crownScale"] as const)[Math.floor((n - 1) / 4)];
        expect(after[part]).toBeGreaterThan(before[part]);
      } else {
        expect(after.color).not.toBe(before.color);
        expect(after.color).toMatch(/^#[0-9a-f]{6}$/);
      }
      expect(Boolean(after.gained)).toBe(n % 4 === 0);
      if (after.gained) expect(after.gained).toBe(before.next);
    }
  });

  it("デモと子どもごとに分かれ、場面を変えても続きから始まる", () => {
    expect(earnFriendHeart(undefined, 0)).toBe(1);
    expect(earnFriendHeart("child-1", 0)).toBe(1);
    expect(earnFriendHeart("child-1", 0)).toBe(2);
    expect(getFriendHearts()).toBe(1);
    expect(getFriendHearts("child-1")).toBe(2);
    expect(getFriendHearts("child-2")).toBe(0);
    expect(localStorage.length).toBe(2);
    expect(localStorage.getItem(localStorage.key(0)!)).toBe("1");
  });

  it("壊れた値を受け付けず、端末に保存できないときも場面の中では成長する", () => {
    earnFriendHeart(undefined, 0);
    for (const bad of ["NaN", "-1", "10.5", "1e99", "{}"]) {
      localStorage.setItem(localStorage.key(0)!, bad);
      expect(getFriendHearts()).toBe(0);
    }
    const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); });
    try {
      expect(earnFriendHeart(undefined, 7)).toBe(8);
    } finally {
      write.mockRestore();
    }
  });
});
