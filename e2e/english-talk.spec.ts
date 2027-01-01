import { expect, test, type Page } from "@playwright/test";

test("えいごで おはなし: シーン一覧が開き、シーンを選べる", async ({ page }) => {
  const response = await page.goto("/child/english-talk");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "えいごで おはなし" })).toBeVisible();
  for (const name of ["ともだちと", "がっこうで", "おでかけ"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }

  const cards = page.locator('a[href^="/child/english-talk/"]');
  expect(await cards.count()).toBeGreaterThanOrEqual(12);
  const has3d = await page.evaluate(() => typeof Worker !== "undefined" &&
    typeof OffscreenCanvas !== "undefined" && !!new OffscreenCanvas(1, 1).getContext("webgl2"));
  const faces = page.locator(`button canvas[data-view="${has3d ? "3d" : "flat"}"]`);
  await expect(faces).toHaveCount(4);
  // 描画に失敗して透明になった顔や、背景だけのカードを見逃さない。
  const filled = await faces.evaluateAll((canvases) => canvases.map((node) => {
    const canvas = node as HTMLCanvasElement;
    const { width, height } = canvas;
    const rgba = canvas.getContext("2d")!.getImageData(0, 0, width, height).data;
    let count = 0;
    for (let i = 3; i < rgba.length; i += 4) if (rgba[i] > 128) count++;
    return count / (width * height);
  }));
  for (const fraction of filled) expect(fraction).toBeGreaterThan(0.15);
  const thumbs = await cards.evaluateAll((links) => Promise.all(links.map(async (link) => {
    const thumb = getComputedStyle(link.firstElementChild!).backgroundImage;
    const src = thumb.match(/url\("([^"]+\.webp)"\)/)?.[1];
    if (!src) return "";
    const image = new Image();
    image.src = src;
    await image.decode();
    return image.naturalWidth >= 480 ? src : "";
  })));
  expect(thumbs).not.toContain("");
  expect(new Set(thumbs).size).toBe(thumbs.length);
  await page.getByRole("button", { name: "ミアちゃんに あいさつ" }).click();
  await expect(page.getByText("Hi! I'm Mia!", { exact: true })).toBeVisible();

  await cards.first().click();
  await expect(page).toHaveURL(/\/child\/english-talk\/[a-z-]+/);
  await expect(page.getByRole("button", { name: /おはなしを はじめる/ })).toBeVisible();
});

test("一覧で3Dの準備ができない端末でも、あいさつして選んだ子とあそべる", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "OffscreenCanvas", { value: undefined }));
  await page.goto("/child/english-talk");
  await expect(page.locator('button canvas[data-view="flat"]')).toHaveCount(4);
  await page.getByRole("button", { name: "リクくんに あいさつ" }).click();
  await expect(page.getByText("Hi! I'm Riku!", { exact: true })).toBeVisible();
  const launcher = page.getByRole("button", { name: "おおきく みて あそぶ" });
  await launcher.click();
  const dialog = page.getByRole("dialog", { name: "おともだちと あそぼう" });
  await expect(dialog.getByRole("button", { name: "リク", exact: true })).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: "とじる" }).click();
  await expect(launcher).toBeFocused();
});

test("えいごで おはなし: はじめるを押すまで、えいごの音声は読み込まれない", async ({ page }) => {
  const ttsRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/ai/tts")) ttsRequests.push(request.url());
  });

  await page.goto("/child/english-talk/greeting");
  await expect(page.getByRole("button", { name: /おはなしを はじめる/ })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1_000);

  expect(ttsRequests).toEqual([]);
});

/** 音を出す呼び出し(<audio>・Web Audio・ブラウザの読み上げ)を数える。通信(先読み)ではなく、実際に鳴らすことを見る。 */
const recordPlayback = () => {
  const played: string[] = [];
  Object.assign(window, { __played: played });
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) {
    played.push("media");
    return play.apply(this, args);
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    // audioUnlock が最初の操作で送る1サンプルの無音だけを除く。声・効果音は数える。
    const buffer = this.buffer;
    const unlock = buffer?.length === 1 && buffer.numberOfChannels === 1 &&
      buffer.sampleRate === 22050 && buffer.getChannelData(0)[0] === 0;
    if (!unlock) played.push("buffer");
    return start.apply(this, args);
  };
  const synth = window.speechSynthesis;
  if (synth) {
    const speak = synth.speak.bind(synth);
    synth.speak = (utterance) => {
      played.push(`speech:${utterance.text}`);
      return speak(utterance);
    };
  }
};

const playedSounds = (page: Page) => page.evaluate(() => (window as unknown as { __played: string[] }).__played);

test("大きく表示して、回転・拡大・ダンス。発声も採点も勝手に始めない", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (/\/api\/(?:ai\/tts|english-talk\/check|english-talk\/complete)/.test(request.url())) requests.push(request.url());
  });
  await page.addInitScript(recordPlayback);
  await page.goto("/child/english-talk");
  const launch = page.getByRole("button", { name: "おおきく みて あそぶ" });
  await launch.click();
  const viewer = page.getByRole("dialog", { name: "おともだちと あそぼう" });
  const friend = viewer.getByTestId("talk-friend");
  const control = (name: string) => viewer.getByRole("button", { name, exact: true });
  await expect(viewer).toBeVisible();
  const hearts = await friend.getAttribute("data-growth");
  await control("ミア").click();
  await control("ちかくで みる").click();
  await expect(viewer.getByText("Hi! I'm Mia!")).toBeVisible();
  await expect(control("ぜんしん みる")).toBeVisible();
  const available = await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"));
  await expect(friend).toHaveAttribute("data-view", available ? "3d" : "flat");
  if (available) {
    const { x, y, width, height } = (await friend.boundingBox())!;
    await page.mouse.move(x + width * 0.4, y + height * 0.55);
    await page.mouse.down();
    await page.mouse.move(x + width * 0.8, y + height * 0.54, { steps: 5 });
    await expect(friend).toHaveAttribute("data-turning", "true");
    await page.mouse.up();
    await expect(friend).not.toHaveAttribute("data-turning");
    await friend.focus();
    await page.keyboard.press("ArrowLeft");
  }
  expect(await playedSounds(page)).toEqual([]);
  await control("ぜんしん みる").click();
  await control("こえを けす").click();
  for (const name of ["ふわり", "リク", "ミア", "ひなた"]) {
    await control(name).click();
    await control("ダンス").click();
    await expect(friend).toHaveAttribute("data-action", "dance");
    await expect(friend).toHaveAttribute("data-growth", hearts!);
    await expect(friend).toHaveAttribute("data-view", available ? "3d" : "flat");
  }
  await control("カフェへ").click();
  await control("もちもの").click();
  await control("カップケーキ").click();
  await expect(friend).toHaveAttribute("data-action", "show");
  await expect(friend).toHaveAttribute("data-item", "cupcake");
  await expect(viewer.getByText("A cupcake.")).toBeVisible();
  await control("うごき").click();
  await control("ハイタッチ").click();
  await expect(friend).toHaveAttribute("data-item", "cupcake");
  await control("ミア").click();
  await expect(friend).not.toHaveAttribute("data-item");
  await expect(friend).toHaveAttribute("data-growth", hearts!);
  await page.keyboard.press("Escape");
  await expect(viewer).not.toBeVisible();
  await expect(launch).toBeFocused();
  expect(await playedSounds(page)).toEqual([]);
  expect(requests).toEqual([]);
});

test("3D 表示が中断しても友達のボタンは残り、復帰後も同じ会話を続けられる", async ({ page }) => {
  await page.goto("/child/english-talk/lost");
  const friend = page.getByTestId("talk-friend");
  const stage = page.getByTestId("three-talk-stage").locator("canvas");
  await expect(friend).toHaveAttribute("data-view", /^(3d|flat)$/);
  const initial = await friend.getAttribute("data-growth");
  const interrupted = await stage.evaluate((canvas: HTMLCanvasElement) => {
    const ext = canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context");
    if (!ext) return false;
    Object.assign(window, { restoreScene: () => ext.restoreContext() });
    ext.loseContext();
    return true;
  });
  if (interrupted) {
    await expect(friend).toHaveAttribute("data-view", "flat");
    await expect(friend.locator("canvas")).toBeVisible();
    await page.evaluate(() => (window as unknown as { restoreScene: () => void }).restoreScene());
    await expect(friend).toHaveAttribute("data-view", "3d", { timeout: 12_000 });
    await expect(stage).toBeVisible();
  }
  await expect(friend).toHaveAttribute("data-growth", initial!);
  await expect(page.getByRole("button", { name: /おはなしを はじめる/ })).toBeVisible();
});

test("えいごで おはなし: こたえたあとも、つぎへ を押すまで次の問いは読まれない", async ({ page }) => {
  await page.addInitScript(recordPlayback);
  await page.goto("/child/english-talk/greeting");
  await page.getByRole("button", { name: /おはなしを はじめる/ }).click();
  // 声のかわりに「こたえの ヒント」(4択)で答える
  await page.getByRole("button", { name: /こたえの ヒント（えらんで こたえる）/ }).click();
  await page.getByRole("button", { name: "My name is Yuki.", exact: true }).click();
  await expect(page.getByText(/ばっちり つたわったよ/)).toBeVisible();

  // ほめる声は答えへの返事なので鳴ってよい。そのあとは、自動では何も鳴らさない
  await page.waitForTimeout(1_500);
  const settled = (await playedSounds(page)).length;
  await page.waitForTimeout(1_500);
  const after = await playedSounds(page);
  expect(after).toHaveLength(settled);
  expect(after.some((sound) => sound.includes("How are you?"))).toBe(false);

  await page.getByRole("button", { name: "つぎへ ▶" }).click();
  await expect(page.getByText("How are you?").first()).toBeVisible();
  await expect.poll(async () => (await playedSounds(page)).length).toBeGreaterThan(settled);
});

test("えいごで おはなし: 存在しないシーンは 404", async ({ page }) => {
  const response = await page.goto("/child/english-talk/no-such-scene");
  expect(response?.status()).toBe(404);
});

test("3D とサーバー音声が使えないときも、タッチであいさつ・ゆっくり再生・消音ができる", async ({ page }) => {
  await page.route("**/api/ai/tts", (route) => route.fulfill({ status: 200, json: { success: false } }));
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type.startsWith("webgl")) return null;
        return Reflect.apply(context, this, [type, ...rest]);
      },
    });
    let speaking = false;
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
      getVoices: () => [],
      get speaking() { return speaking; },
      speak(line: SpeechSynthesisUtterance) {
        speaking = true;
        document.body.dataset.line = line.text;
        document.body.dataset.rate = String(line.rate);
        line.onstart?.(new Event("start") as SpeechSynthesisEvent);
      },
      cancel() { speaking = false; },
    } });
  });
  await page.goto("/child/english-talk");
  const mia = page.getByRole("button", { name: "ミアちゃんに あいさつ" });
  await expect(mia).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute("data-line");
  await mia.click();
  await expect(page.locator("body")).toHaveAttribute("data-line", "Hi! I'm Mia!");
  await expect(page.getByText("Hi! I'm Mia!", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "リクくんに あいさつ" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-line", "Hi! I'm Riku!");
  await page.locator('a[href="/child/english-talk/borrow"]').click();
  const buddy = page.getByTestId("talk-friend");
  await expect(buddy.locator("canvas")).toBeVisible();
  await expect(buddy).toHaveAttribute("data-voice", "idle");
  await buddy.click();
  await expect(buddy).toHaveAttribute("data-voice", "playing");
  await expect(page.locator("body")).toHaveAttribute("data-line", "Hi! I'm Mia!");
  await page.getByRole("button", { name: /おはなしを はじめる/ }).click();
  await expect(page.locator("body")).toHaveAttribute("data-line", "Let's draw a cat.");
  await expect(page.locator("body")).toHaveAttribute("data-rate", /^0\.8/);
  await buddy.click();
  await expect(page.locator("body")).toHaveAttribute("data-rate", /^0\.6/);
  await page.getByRole("button", { name: "おとを けす" }).click();
  await expect(buddy).toHaveAttribute("data-voice", "idle");
  await expect(page.getByRole("button", { name: "もういちど きく" })).toHaveCount(0);
  await expect(buddy).toHaveAccessibleName(/てを ふる/);
  await page.getByRole("button", { name: "おとを ならす" }).click();
  await expect(buddy).toHaveAccessibleName(/ゆっくり きく/);
  await expect(buddy).toHaveAttribute("data-growth", "0");
});

test("ききかえす練習で Pardon と、まだわからないという返事を声で伝えられる", async ({ page }) => {
  // 端末の音声認識だけを置き換える。発話の解釈、判定、返事、復習は実際の画面と API で確かめる。
  await page.addInitScript(() => {
    const lines = ["Pardon?", "Can you speak more slowly?", "Please show me.", "I don't understand."];
    class Recognition {
      onresult?: (event: unknown) => void;
      start() {
        const transcript = lines.shift();
        if (!transcript) throw new Error("Unexpected microphone start");
        const result = Object.assign([{ transcript, confidence: 1 }], { isFinal: true });
        window.setTimeout(() => this.onresult?.({ results: [result] }), 50);
      }
    }
    Object.assign(window, { SpeechRecognition: Recognition });
  });
  await page.goto("/child/english-talk/clarify");
  await page.getByRole("button", { name: /おはなしを はじめる/ }).click();
  for (const [index, reply] of [
    "Sure. Take out some paper.",
    "Fold ... the paper ... in half.",
    "Like this. Watch my hands.",
    "That's OK. Let's do it together.",
  ].entries()) {
    await page.getByRole("button", { name: /こえで こたえる|すぐ はなす/ }).click();
    await expect(page.getByText(reply, { exact: true })).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: index === 3 ? "おわる ▶" : "つぎへ ▶" }).click();
  }
  const review = page.getByRole("region", { name: "きょう れんしゅうした ことば" });
  await review.getByRole("button", { name: "まえの ことば" }).click();
  await expect(review.getByText("Not yet.", { exact: true })).toBeVisible();
  await expect(review.getByText("I don't understand.", { exact: true })).toHaveCount(0);
});

test("えんぴつを借りて返し、選んだ色でおさらいする。試聴は解答にならない", async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  const checks: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/english-talk/check")) checks.push(request.postDataJSON().turnId);
  });
  await page.goto("/child/english-talk");
  await page.getByRole("link", { name: /えんぴつを かして/ }).click();
  const friend = page.getByTestId("talk-friend");
  await expect(friend).toHaveAttribute("data-growth", "0");
  await page.getByRole("button", { name: /おはなしを はじめる/ }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  for (const [index, [answer, reply]] of [
    ["Can I borrow a pencil?", "Sure! I have two."],
    ["Red, please.", "The red one. OK!"],
    ["Thank you!", "You're welcome. Have fun!"],
    ["Yes. Here you go!", "Thanks! I love your cat."],
  ].entries()) {
    if (index === 1) {
      await button("あお の えいご").click();
      await expect(page.getByText("Blue", { exact: true })).toBeVisible();
      await expect(friend).toHaveAttribute("data-action", "showBlue");
      await button("あか の えいご").click();
      await expect(page.getByText("Red", { exact: true })).toBeVisible();
      await expect(friend).toHaveAttribute("data-action", "showRed");
      await expect(friend).toHaveAttribute("data-growth", "1");
      await expect(friend).toHaveAttribute("data-item", "pencils");
      expect(checks).toHaveLength(1);
    }
    await page.getByRole("button", { name: /こたえの ヒント（えらんで こたえる）/ }).click();
    await expect(page.getByText(reply, { exact: true })).toHaveCount(0);
    await button(`${answer} を きく`).click();
    expect(checks).toHaveLength(index);
    await button(answer).click();
    await expect(page.getByText(reply, { exact: true })).toBeVisible();
    await expect(friend).toHaveAttribute("data-growth", String(index + 1));
    if (index === 1) {
      await expect(friend).toHaveAttribute("data-item", "redPencil");
      await friend.click();
      await expect(friend).toHaveAttribute("data-action", "highFive");
      await expect(friend).toHaveAttribute("data-growth", "2");
    }
    if (index === 3) await expect(page.getByTestId("friendship-meter")).toContainText("おはな");
    await button(index < 3 ? "つぎへ ▶" : "おわる ▶").click();
    if (index === 1) await expect(friend).toHaveAttribute("data-item", "redPencil");
  }
  const review = page.getByRole("region", { name: "きょう れんしゅうした ことば" });
  await expect(friend).toHaveAccessibleName(/いっしょに ダンス/);
  await expect(friend).toBeInViewport({ ratio: 0.9 });
  await expect(review.getByText("Can I borrow a pencil?", { exact: true })).toBeVisible();
  await button("おてほんを かくす").click();
  await button("つぎの ことば").click();
  await expect(review.getByText("Red or blue?", { exact: true })).toBeVisible();
  await expect(review.getByText("Red, please.", { exact: true })).toHaveCount(0);
  await button("おてほんを みる").click();
  await expect(review.getByText("Red, please.", { exact: true })).toBeVisible();
  await expect(review.getByText("The red one. OK!", { exact: true })).toBeVisible();
  const practice = page.getByRole("region", { name: "おうちで やってみよう" });
  const newLine = practice.getByText("Can I borrow an eraser?", { exact: true });
  await expect(newLine).toBeHidden();
  await practice.getByText("いいかたの れいを みる").click();
  await expect(newLine).toBeVisible();
  await button("Can I borrow an eraser? を きく").click();
  expect(checks).toEqual(["borrow-pencil", "borrow-color", "borrow-thanks", "borrow-return"]);
  await friend.click();
  await expect(friend).toHaveAttribute("data-action", "dance");
  await button("もういちど").click();
  await expect(review).toHaveCount(0);
  await expect(page.getByRole("button", { name: /おはなしを はじめる/ })).toBeVisible();
  await page.goto("/child/english-talk/cafe");
  await expect(friend).toHaveAttribute("data-growth", "4");
});

test("音声の途中結果は即時表示し、確定した答えだけで会話を進める", async ({ page }) => {
  // 実際の児童の音声や外部AIを使わず、ブラウザの認識イベントを再現する。
  await page.route("**/api/ai/tts", (route) => route.fulfill({ status: 200, json: { success: false } }));
  await page.addInitScript(() => {
    const browser = window as unknown as { SpeechRecognition: unknown; webkitSpeechRecognition: unknown; __emitVoice?: (text: string, final: boolean) => void };
    class Recognition {
      onresult: ((event: unknown) => void) | null = null;
      start() {
        browser.__emitVoice = (text, final) => this.onresult?.({ results: [Object.assign([{ transcript: text }], { isFinal: final })] });
      }
      abort() { delete browser.__emitVoice; }
      stop() {}
    }
    browser.SpeechRecognition = Recognition;
    browser.webkitSpeechRecognition = Recognition;
  });
  const submitted: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/english-talk/check")) submitted.push(request.postDataJSON().answer);
  });
  await page.goto("/child/english-talk/park");
  await page.getByRole("button", { name: /おはなしを はじめる/ }).click();
  await page.getByRole("button", { name: /タップで すぐ はなす|こえで こたえる（タップでマイクON）/ }).click();
  const emit = (text: string, final: boolean) => page.evaluate(({ text, final }) => {
    (window as unknown as { __emitVoice: (text: string, final: boolean) => void }).__emitVoice(text, final);
  }, { text, final });
  await expect.poll(() => page.evaluate(() => typeof (window as unknown as { __emitVoice?: unknown }).__emitVoice)).toBe("function");
  await emit("No", false);
  await expect(page.getByTestId("live-transcript")).toContainText("No");
  await page.waitForTimeout(800);
  expect(submitted).toEqual([]);
  await emit("Yes, I do.", true);
  await expect(page.getByTestId("heard-utterance")).toContainText("Yes, I do.");
  await expect(page.getByText("Me too! I like soccer.", { exact: true })).toBeVisible();
  expect(submitted).toEqual(["Yes, I do."]);
});
