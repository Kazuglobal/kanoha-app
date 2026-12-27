/** 「なかよし」は英会話だけの見た目の変化。おこづかい・着せかえの解放条件には使わない。 */
export const HEARTS_PER_LEVEL = 4;

const gifts = ["おはな", "リボン", "はね", "おうかん"] as const;
const colors = [
  { name: "ももいろ", hex: "#ff679e" },
  { name: "そらいろ", hex: "#52c4ff" },
  { name: "ミント", hex: "#4fdaae" },
  { name: "すみれいろ", hex: "#ab8aff" },
  { name: "レモン", hex: "#ffca39" },
  { name: "いちごいろ", hex: "#ff525f" },
] as const;

const colorAt = (level: number) => colors[Math.max(0, level - gifts.length - 1) % colors.length];
const giftAt = (step: number) => gifts[step - 1] ?? colorAt(step + 1).name + "の かざり";

/** 小さく現れて、4こで完成。完成したかざりはそのまま残す。 */
function accessoryScale(hearts: number) {
  if (hearts <= 0) return 0;
  return 0.26 + 0.74 * Math.min(1, hearts / HEARTS_PER_LEVEL);
}

/** おうかんが完成したあとも、正解のたびに次の色へ少しずつ変わる。 */
function accessoryColor(level: number, hearts: number) {
  const from = colorAt(level).hex;
  const to = colorAt(level + 1).hex;
  if (from === to || !hearts) return from;
  return "#" + [1, 3, 5].map((i) => {
    const a = parseInt(from.slice(i, i + 2), 16);
    const b = parseInt(to.slice(i, i + 2), 16);
    return Math.round(a + (b - a) * hearts / HEARTS_PER_LEVEL).toString(16).padStart(2, "0");
  }).join("");
}

function safeCount(value: number): number {
  return Number.isSafeInteger(value) && value >= 0 ? Math.min(value, 999999) : 0;
}

export function friendGrowth(count: number) {
  const total = safeCount(count);
  const step = Math.floor(total / HEARTS_PER_LEVEL);
  const hearts = total % HEARTS_PER_LEVEL;
  const level = step + 1;
  return {
    level, total, hearts,
    remaining: HEARTS_PER_LEVEL - hearts,
    next: giftAt(level),
    gained: total > 0 && hearts === 0 ? giftAt(step) : null,
    flower: Math.min(total, HEARTS_PER_LEVEL),
    ribbonScale: accessoryScale(total - HEARTS_PER_LEVEL),
    wingScale: accessoryScale(total - 2 * HEARTS_PER_LEVEL),
    crownScale: accessoryScale(total - 3 * HEARTS_PER_LEVEL),
    color: accessoryColor(level, hearts),
  };
}

export type FriendGrowth = ReturnType<typeof friendGrowth>;

// この端末で出会うおともだち全員で共有する。子どもの発話・名前・回答履歴は残さない。
const keyFor = (childId?: string) => "kanoha_talk_hearts_v1" + (childId ? ":" + childId : "");

export function getFriendHearts(childId?: string): number {
  if (typeof window === "undefined") return 0;
  try {
    return safeCount(Number(localStorage.getItem(keyFor(childId))));
  } catch {
    return 0;
  }
}

export function earnFriendHeart(childId: string | undefined, current: number): number {
  const next = safeCount(Math.max(getFriendHearts(childId), current) + 1);
  try {
    localStorage.setItem(keyFor(childId), String(next));
  } catch {
    // ストレージが使用できなくても、今開いている場面では成長を続ける。
  }
  return next;
}
