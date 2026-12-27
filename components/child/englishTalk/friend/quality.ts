/** タブ復帰や読み込み直後の長い一コマではなく、実際に続いた描画の遅れで判断する。 */
export function motionBudget() {
  let behind = 0;
  let recovered = 0;
  let limited = false;
  return (ms: number, moving: boolean) => {
    if (ms > 0 && ms < 800) {
      if (!moving) {
        behind = 0;
        recovered = ms < 56 ? recovered + 1 : 0;
        if (recovered >= 36) limited = false;
      } else if (!limited) {
        recovered = 0;
        behind = ms > 55 ? behind + 1 : Math.max(0, behind - 1);
        if (behind >= 5) limited = true;
      } else {
        recovered = 0;
      }
    }
    return moving && limited;
  };
}

/** 全身用と顔用の二段階。ズームの補間中に毎回バッファを作り直さない。 */
export function portraitPixels(scale: number, full: number, near: number, ratio: number, light: boolean) {
  const unit = scale > full * 1.13 ? near : full;
  const pixels = light ? unit * Math.min(1.35, ratio) * 1.31 : unit * ratio * 1.26;
  return Math.round(Math.min(light ? 206 : 284, Math.max(32, pixels)));
}
