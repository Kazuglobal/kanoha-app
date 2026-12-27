import "server-only";
import { FRUIT_INFO } from "@/lib/englishTalk/context";
import { play, borrow, clarify, help } from "./englishTalkSchool";
import { cafe, lost, directions } from "./englishTalkOutings";

/**
 * えいごで おはなし(英会話れんしゅう)のシーン定義。
 * 背景は public/scenes/*.svg のテンプレ画像(生成コストなし)。
 * accept は「声のこたえ」を判定するキーワード群で、サーバーだけが読む(クライアントへ渡さない)。
 * 各グループのどれか1つが含まれれば合格。すべてのグループを満たすと正解。
 * アポストロフィは判定前に取り除くので、ここにも付けない(I'm → im)。
 */

/** 判定後の復習に使う例文。子どもの発話は使わず、教材の文だけを返す。 */
export interface TalkExchange {
  readonly modelAnswer: string;
  readonly modelAnswerJa: string;
  readonly replyEn: string;
  readonly replyJa: string;
  /** えんぴつを選んだときだけ、教材で指定した色を手渡す演出に使う。 */
  readonly pencilColor?: "red" | "blue";
  /** 返事に合わせたしぐさや絵。判定するまではクライアントに渡さない。 */
  readonly reaction?: "nod" | "sleepy";
  readonly replyVisual?: string;
  readonly quantity?: number;
}

export interface TalkVariant extends TalkExchange {
  /** この意味の答えを見分ける語句。先に書いた言い方から照合する。 */
  readonly phrases: readonly string[];
}

/** 採点しない応用練習。最後のやりとりの後にだけ、別の場面の例文を届ける。 */
export interface TalkPractice {
  readonly exampleEn: string;
  readonly exampleJa: string;
}

export interface TalkTurn extends TalkExchange {
  readonly id: string;
  /** 自分の役と、何をしたいか。答えの英文は含めない。 */
  readonly goalJa: string;
  /** かのはちゃんが英語で話すセリフ */
  readonly prompt: string;
  /** 英語が分からないときに日本語で聞きなおすセリフ */
  readonly promptJa: string;
  /** こたえかたのヒント(日本語) */
  readonly answerHintJa: string;
  /** まちがえたときにすぐ英語で返すフィードバックセリフ */
  readonly feedbackEn?: string;
  /** 4択。自由に答える場面では variants の例文も正解。表示順はシャッフルする。 */
  readonly choices: readonly [string, string, string, string];
  readonly variants?: readonly TalkVariant[];
  /** 聞き返しや助けを求める練習では、ヒントの合図と重なる英語も判定する。 */
  readonly practiceHelp?: boolean;
  readonly accept: readonly (readonly string[])[];
  /** 単独なら通じる短い言い方。文の一部としては拾わない。 */
  readonly shortAnswers?: readonly string[];
  /**
   * accept に合っていても、これらの語句が入っていたら正解にしない(「How are you?」に「Good morning」など)。
   * 語句の並びで探す。
   */
  readonly reject?: readonly string[];
  /**
   * すきなものを聞くなど、答えが決まっていない問い。キーワードに合わない英語の答えを、
   * ログイン中の子だけ AI がゆるく判定してよい。ふつうの問いは false(名前を聞く問いは必ず false)。
   */
  readonly aiJudge?: boolean;
  /** シーンの中で注目させるもの(絵文字) */
  readonly visual?: string;
}

export interface TalkScene {
  readonly id: string;
  readonly title: string;
  readonly titleEn: string;
  readonly description: string;
  /** 練習のあとに親子で試せる、短い声かけ。 */
  readonly tryItJa: string;
  readonly practice: TalkPractice;
  readonly emoji: string;
  readonly background: string;
  readonly turns: readonly TalkTurn[];
}

const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"] as const;
const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

// 声で選べる動物。一般的な好みは複数形で言うので、不規則な複数形も教材側で決めておく。
const OTHER_ANIMALS: readonly TalkVariant[] = [
  ["monkey", "さる"], ["rabbit", "うさぎ"], ["dog", "いぬ"], ["cat", "ねこ"],
  ["tiger", "とら"], ["koala", "コアラ"], ["bear", "くま"], ["horse", "うま"],
  ["pig", "ぶた"], ["cow", "うし"], ["sheep", "ひつじ", "sheep"], ["zebra", "しまうま"],
  ["penguin", "ペンギン"], ["bird", "とり"], ["fish", "さかな", "fish"], ["mouse", "ねずみ", "mice"],
  ["duck", "あひる"], ["frog", "かえる"], ["snake", "へび"], ["whale", "くじら"],
  ["dolphin", "イルカ"], ["hippo", "かば"], ["camel", "らくだ"], ["kangaroo", "カンガルー"],
  ["owl", "ふくろう"], ["fox", "きつね", "foxes"], ["wolf", "おおかみ", "wolves"],
  ["seal", "あざらし"], ["capybara", "カピバラ"], ["hamster", "ハムスター"],
].map(([singular, nameJa, plural = `${singular}s`]) => ({
  phrases: singular === plural ? [singular] : [singular, plural],
  replyVisual: "🐾",
  modelAnswer: `I like ${plural}.`, modelAnswerJa: `${nameJa}が すき。`,
  replyEn: `${capitalize(plural)}! I like elephants.`, replyJa: `${nameJa}かあ！ わたしは ぞうが すき。`,
}));

const BYE = ["goodbye", "good bye", "bye", "bye bye", "byebye", "see you", "see ya"] as const;

const greeting: TalkScene = {
  id: "greeting",
  title: "あいさつ しよう",
  titleEn: "Hello!",
  description: "あだなで あいさつして、きぶんを つたえよう",
  tryItJa: "うさぎの ぬいぐるみの やくだよ。あだなは バニー。あいさつしてみよう。",
  practice: { exampleEn: "Hi! I'm Bunny. Nice to meet you!", exampleJa: "やあ！ バニーだよ。あえて うれしいな！" },
  emoji: "👋",
  background: "/scenes/greeting.svg",
  turns: [
    {
      id: "greeting-name",
      goalJa: "ほんとうの なまえは いわずに、あだなで あいさつしよう",
      prompt: "Hello! I'm Fuwari. What's your name?",
      promptJa: "こんにちは！ わたしは ふわり。すきな やくに なりきって、なまえを おしえて。",
      answerHintJa: "ほんとうの なまえは いわないでね。I'm の あとに あだなを つけよう。",
      feedbackEn: "Try a pretend name. My name is Yuki.",
      modelAnswer: "My name is Yuki.",
      modelAnswerJa: "わたしの なまえは ゆきです。",
      replyEn: "Hi! I'm glad you're here.",
      replyJa: "やあ！ きてくれて うれしいな。",
      choices: ["My name is Yuki.", "I like apples.", "It's sunny.", "Goodbye!"],
      // 名前の判定は lib/englishTalk/judge.ts の matchesName が行う(名前の言葉があること。「My name is」だけ・「I'm fine」は不正解)。
      // この accept はデータとして残している。AI 判定は使わない(本名を外へ送らない)
      accept: [["my name is", "name is", "call me"]],
      visual: "🙂",
    },
    {
      id: "greeting-how-are-you",
      replyVisual: "🙂",
      goalJa: "いまの きぶんを つたえよう",
      prompt: "How are you?",
      promptJa: "げんき？ ごきげんは どう？",
      answerHintJa: "げんきなら fine、ねむいなら sleepy。どっちでも いいよ。",
      feedbackEn: "You can say how you feel. I'm fine, thank you.",
      modelAnswer: "I'm fine, thank you.",
      modelAnswerJa: "げんきだよ、ありがとう。",
      replyEn: "Thanks for telling me!",
      replyJa: "おしえてくれて ありがとう！",
      choices: ["I'm fine, thank you.", "I'm sleepy.", "I'm happy.", "I'm seven."],
      variants: [
        { phrases: ["sleepy"], replyVisual: "😴", reaction: "sleepy", modelAnswer: "I'm sleepy.", modelAnswerJa: "ねむいな。", replyEn: "Me too. Let's sit down.", replyJa: "わたしも。すわろうか。" },
        { phrases: ["sad", "not happy"], replyVisual: "😢", reaction: "nod", modelAnswer: "I'm sad.", modelAnswerJa: "かなしいな。", replyEn: "I'm here for you.", replyJa: "そばに いるよ。" },
        { phrases: ["happy"], replyVisual: "😆", modelAnswer: "I'm happy.", modelAnswerJa: "うれしいよ。", replyEn: "I'm happy, too!", replyJa: "わたしも うれしいよ！" },
        { phrases: ["not ok", "not okay", "not all right", "not feeling good"], replyVisual: "😟", reaction: "nod", modelAnswer: "I'm not OK.", modelAnswerJa: "だいじょうぶじゃないよ。", replyEn: "I'm here for you.", replyJa: "そばに いるよ。" },
        { phrases: ["not bad", "so so", "okay", "ok", "all right"], replyVisual: "🙂", modelAnswer: "I'm OK.", modelAnswerJa: "まあまあだよ。", replyEn: "It's good to see you!", replyJa: "あえて うれしいよ！" },
        { phrases: ["sick", "bad", "not well", "not good", "not fine", "not feeling well", "don't feel well", "do not feel well", "don't feel good", "do not feel good"], replyVisual: "🤒", reaction: "nod", modelAnswer: "I don't feel well.", modelAnswerJa: "ぐあいが わるいよ。", replyEn: "Let's tell a grown-up.", replyJa: "おとなに つたえよう。" },
        { phrases: ["tired"], replyVisual: "😮‍💨", reaction: "nod", modelAnswer: "I'm tired.", modelAnswerJa: "つかれたよ。", replyEn: "Let's take a break.", replyJa: "ひとやすみ しよう。" },
        { phrases: ["hungry"], replyVisual: "🍙", modelAnswer: "I'm hungry.", modelAnswerJa: "おなかが すいたよ。", replyEn: "It's almost lunchtime.", replyJa: "もうすぐ おひるだよ。" },
        { phrases: ["thirsty"], replyVisual: "💧", modelAnswer: "I'm thirsty.", modelAnswerJa: "のどが かわいたよ。", replyEn: "Let's get some water.", replyJa: "みずを のみに いこう。" },
        { phrases: ["excited"], replyVisual: "🤩", modelAnswer: "I'm excited!", modelAnswerJa: "わくわく しているよ！", replyEn: "Me too! I can't wait.", replyJa: "わたしも！ まちきれないな。" },
        { phrases: ["angry", "mad"], replyVisual: "😠", reaction: "nod", modelAnswer: "I'm angry.", modelAnswerJa: "おこっているよ。", replyEn: "I'm listening.", replyJa: "はなしを きくよ。" },
        { phrases: ["cold"], replyVisual: "🥶", reaction: "nod", modelAnswer: "I'm cold.", modelAnswerJa: "さむいよ。", replyEn: "Let's go inside.", replyJa: "なかに はいろう。" },
        { phrases: ["hot"], replyVisual: "🥵", reaction: "nod", modelAnswer: "I'm hot.", modelAnswerJa: "あついよ。", replyEn: "Let's sit in the shade.", replyJa: "ひかげに すわろう。" },
        { phrases: ["nervous", "scared"], replyVisual: "😟", reaction: "nod", modelAnswer: "I'm nervous.", modelAnswerJa: "どきどき しているよ。", replyEn: "We can try together.", replyJa: "いっしょに やってみよう。" },
      ],
      accept: [["fine", "good", "great", "well"]],
      // 「Good」は元気のこたえだが、「Good morning / night / bye」は別のあいさつ
      reject: ["good morning", "good night", "good afternoon", "good evening", "good bye", "goodbye"],
      visual: "😊",
    },
    {
      id: "greeting-age",
      goalJa: "やくの としを きめて いってみよう",
      prompt: "How old are you?",
      promptJa: "あなたは なんさい？",
      answerHintJa: "I'm の あとに かずを つけよう。7は seven、8は eight。",
      feedbackEn: "Good try! To tell your age, say: I'm seven.",
      modelAnswer: "I'm seven.",
      modelAnswerJa: "わたしは 7さいです。",
      replyEn: "I'm eight!",
      replyJa: "わたしは 8さい！",
      choices: ["I'm seven.", "I'm eight.", "I'm fine.", "Thank you."],
      variants: NUMBERS.map((number, index) => ({
        phrases: [number], modelAnswer: `I'm ${number}.`, modelAnswerJa: `わたしは ${index + 1}さいです。`,
        replyVisual: "🎂 " + (index + 1),
        replyEn: number === "eight" ? "We're the same age!" : "I'm eight!",
        replyJa: number === "eight" ? "おなじ としだね！" : "わたしは 8さい！",
      })),
      accept: [[...NUMBERS]],
      visual: "🎂",
    },
    {
      id: "greeting-nice",
      goalJa: "あえて うれしい きもちを かえそう",
      prompt: "Nice to meet you!",
      promptJa: "あえて うれしいな！ よろしくね！",
      answerHintJa: "おなじ ことばの さいごに too を つけると「わたしも」だよ。",
      feedbackEn: "Close! You can reply: Nice to meet you, too.",
      modelAnswer: "Nice to meet you, too.",
      modelAnswerJa: "わたしも あえて うれしいよ。",
      replyEn: "Let's be friends!",
      replyJa: "ともだちに なろうね！",
      choices: ["Nice to meet you, too.", "I'm hungry.", "Yes, it is.", "Red, please."],
      accept: [
        [
          "nice to meet you", "nice to see you", "nice to meet ya", "nice meeting you",
          "pleased to meet you", "glad to meet you", "me too", "you too",
        ],
      ],
      visual: "🤝",
    },
  ],
};

const shop: TalkScene = {
  id: "shop",
  title: "おみせで かいもの",
  titleEn: "At the fruit shop",
  description: "くだものを えらんで、ほしい かずを たのもう",
  tryItJa: "おみせやさんごっこで、バナナを 2ほん、ひといきで たのんでみよう。",
  practice: { exampleEn: "Two bananas, please.", exampleJa: "バナナを 2ほん ください。" },
  emoji: "🍎",
  background: "/scenes/shop.svg",
  turns: [
    {
      id: "shop-want",
      goalJa: "すきな くだものを たのもう",
      prompt: "Hello! What fruit would you like?",
      promptJa: "いらっしゃいませ！ どの くだものに しますか？",
      answerHintJa: "くだものの なまえの あとに please を つけてみよう。",
      feedbackEn: "Try asking for some fruit. Apples, please.",
      modelAnswer: "Apples, please.",
      modelAnswerJa: "りんごを ください。",
      replyEn: "Of course!",
      replyJa: "かしこまりました！",
      choices: ["Apples, please.", "Bananas, please.", "Oranges, please.", "I'm fine."],
      accept: [["apple", "apples"]],
      variants: FRUIT_INFO.map(({ singular, plural, labelJa, emoji }) => ({
        replyVisual: emoji,
        phrases: singular === "mango" ? [singular, plural, "mangos"] : [singular, plural],
        modelAnswer: `${capitalize(plural)}, please.`, modelAnswerJa: `${labelJa}を ください。`,
        replyEn: `${capitalize(plural)}? Of course!`, replyJa: `${labelJa}ですね。かしこまりました！`,
      })),
      reject: ["don't want", "do not want", "don't like", "do not like", "no thanks", "no fruit"],
      aiJudge: true,
      visual: "🍎🍌🍊",
    },
    {
      id: "shop-how-many",
      goalJa: "ほしい かずを きめて たのもう",
      prompt: "How many apples?",
      promptJa: "りんごは いくつ ほしいですか？",
      answerHintJa: "かずの あとに please。1は one、2は two、3は three。",
      feedbackEn: "Try a number. Three, please.",
      modelAnswer: "Three, please.",
      modelAnswerJa: "3こ ください。",
      replyEn: "I'll get them for you.",
      replyJa: "いま よういしますね。",
      choices: ["Three, please.", "One, please.", "Two, please.", "Red, please."],
      variants: NUMBERS.map((number, index) => ({
        phrases: [number], modelAnswer: `${capitalize(number)}, please.`, modelAnswerJa: `${index + 1}こ ください。`,
        quantity: index + 1,
        replyEn: `${capitalize(number)}. Got it!`, replyJa: `${index + 1}こ ですね！`,
      })),
      accept: [[...NUMBERS]],
      visual: "🍎🍎🍎",
    },
    {
      id: "shop-here-you-are",
      goalJa: "ふくろを うけとって おれいを いおう",
      prompt: "Here you are.",
      promptJa: "はい、どうぞ。",
      answerHintJa: "うけとったら Thank で はじまる おれいを いおう。",
      feedbackEn: "Good try! When you get something, say: Thank you.",
      modelAnswer: "Thank you.",
      modelAnswerJa: "ありがとう。",
      replyEn: "You're welcome!",
      replyJa: "どういたしまして！",
      choices: ["Thank you.", "How are you?", "I'm seven.", "It's a pen."],
      accept: [["thank you", "thanks"]],
      reject: ["no thanks", "no thank you"],
      visual: "🛍️",
    },
    {
      id: "shop-bye",
      goalJa: "おみせを でるときの あいさつを しよう",
      prompt: "Have a nice day!",
      promptJa: "よい いちにちを！",
      answerHintJa: "おわかれの あいさつは Bye からでも いいよ。",
      feedbackEn: "Almost! Wave and say: Goodbye!",
      modelAnswer: "Goodbye!",
      modelAnswerJa: "さようなら！",
      replyEn: "See you next time!",
      replyJa: "また きてね！",
      choices: ["Goodbye!", "You too!", "Apples, please.", "I'm fine."],
      variants: [{ phrases: ["you too", "same to you"], modelAnswer: "You too!", modelAnswerJa: "あなたもね！", replyEn: "Thanks! Bye!", replyJa: "ありがとう！ またね！" }],
      accept: [[...BYE]],
      visual: "👋",
    },
  ],
};

const park: TalkScene = {
  id: "park",
  title: "こうえんで あそぼう",
  titleEn: "At the park",
  description: "すきな あそびや いぬの ボールの はなしを しよう",
  tryItJa: "あおい ものを みつけたら、ゆびを さして いろを おしえよう。",
  practice: { exampleEn: "Look! It's blue.", exampleJa: "みて！ あおいよ。" },
  emoji: "⚽",
  background: "/scenes/park.svg",
  turns: [
    {
      id: "park-soccer",
      goalJa: "すきでも、すきじゃなくても いいよ",
      prompt: "Do you like soccer?",
      promptJa: "サッカーは すき？",
      answerHintJa: "すきなら Yes、すきじゃなければ No から はじめよう。",
      feedbackEn: "You can say yes or no. Let's try: Yes, I do.",
      modelAnswer: "Yes, I do.",
      modelAnswerJa: "うん、すきだよ。",
      replyEn: "Me too! I like soccer.",
      replyJa: "わたしも サッカーが すき！",
      choices: ["Yes, I do.", "No, I don't.", "Three, please.", "Good night."],
      accept: [["yes", "yeah", "yep", "yup", "sure", "ok", "okay", "i do", "i like soccer", "i love soccer", "i like it"]],
      variants: [{
        phrases: ["no", "nope", "i dont", "i do not", "not really", "not much", "hate soccer"],
        modelAnswer: "No, I don't.", modelAnswerJa: "ううん、すきじゃないよ。",
        replyEn: "That's OK! Let's take a walk.", replyJa: "いいよ！ おさんぽ しよう。",
      }],
      visual: "⚽",
    },
    {
      id: "park-dog",
      goalJa: "ちかくに きた どうぶつは なにかな",
      prompt: "Look! What's this?",
      promptJa: "みて！ これは なあに？",
      answerHintJa: "なきごえは ワンワン。It's a の あとに どうぶつの なまえを いおう。",
      feedbackEn: "Close! Look closely, this is a dog! Say: It's a dog.",
      modelAnswer: "It's a dog.",
      modelAnswerJa: "いぬだよ。",
      replyEn: "It has a ball!",
      replyJa: "ボールを もってるよ！",
      choices: ["It's a dog.", "It's a cat.", "It's a bird.", "It's a fish."],
      accept: [["dog", "doggy", "puppy"]],
      reject: ["not", "isn't", "no dog"],
      visual: "🐶",
    },
    {
      id: "park-ball-color",
      goalJa: "いぬが もっている ボールの いろを いおう",
      prompt: "What color is the ball?",
      promptJa: "ボールは なにいろ？",
      answerHintJa: "It's の あとに いろを つけよう。あかは red だよ。",
      feedbackEn: "Almost! The ball is red. Say: It's red.",
      modelAnswer: "It's red.",
      modelAnswerJa: "あかだよ。",
      replyEn: "The dog loves that red ball!",
      replyJa: "あの あかい ボールが だいすきなんだね！",
      choices: ["It's red.", "It's blue.", "It's yellow.", "It's green."],
      accept: [["red"]],
      reject: ["not", "isn't"],
      visual: "🔴",
    },
    {
      id: "park-see-you",
      goalJa: "かえる ともだちに またねと いおう",
      prompt: "It's time to go home. See you!",
      promptJa: "そろそろ かえる じかんだね。またね！",
      answerHintJa: "さいごの ふたことを まねして かえそう。",
      feedbackEn: "Good try! When going home, say: See you!",
      modelAnswer: "See you!",
      modelAnswerJa: "またね！",
      replyEn: "See you tomorrow!",
      replyJa: "また あしたね！",
      choices: ["See you!", "Thank you.", "Yes, it is.", "Apples, please."],
      accept: [[...BYE]],
      visual: "🌇",
    },
  ],
};

const school: TalkScene = {
  id: "school",
  title: "あさの きょうしつ",
  titleEn: "At school",
  description: "あいさつして、じゅぎょうの じゅんびを しよう",
  tryItJa: "ほんを 2さつ ならべよう。こんどは かずと ものの なまえを いっしょに いえるかな？",
  practice: { exampleEn: "We have two books.", exampleJa: "ほんが 2さつ あるよ。" },
  emoji: "🏫",
  background: "/scenes/school.svg",
  turns: [
    {
      id: "school-morning",
      goalJa: "あさの あいさつを かえそう",
      prompt: "Good morning!",
      promptJa: "おはよう！",
      answerHintJa: "あさの あいさつは あいての ことばを まねして いいよ。",
      feedbackEn: "Nice try! In the morning, say: Good morning!",
      modelAnswer: "Good morning!",
      modelAnswerJa: "おはよう！",
      replyEn: "Let's get ready for class.",
      replyJa: "じゅぎょうの じゅんびを しよう。",
      choices: ["Good morning!", "Good night!", "Goodbye!", "Thank you!"],
      accept: [["morning", "goodmorning", "hello", "hi", "hey"]],
      visual: "☀️",
    },
    {
      id: "school-pencil",
      goalJa: "つくえに ある ものの なまえを いおう",
      prompt: "What's this on my desk?",
      promptJa: "つくえの うえの これは なあに？",
      answerHintJa: "えんぴつは pencil。It's a から はじめよう。",
      feedbackEn: "Almost! This is a pencil. Say: It's a pencil.",
      modelAnswer: "It's a pencil.",
      modelAnswerJa: "えんぴつだよ。",
      replyEn: "Oh, that's my pencil!",
      replyJa: "あっ、わたしの えんぴつだ！",
      choices: ["It's a pencil.", "It's an eraser.", "It's a book.", "It's a bag."],
      accept: [["pencil"]],
      reject: ["not", "isn't", "pencil case"],
      visual: "✏️",
    },
    {
      id: "school-books",
      goalJa: "つぎは ほんを かぞえよう",
      prompt: "How many books do we have?",
      promptJa: "ほんは なんさつ あるかな？",
      answerHintJa: "ほんを ゆびさして one、two、three と かぞえてみよう。",
      feedbackEn: "Close! Count the books: one, two, three! Say: Three.",
      modelAnswer: "Three.",
      modelAnswerJa: "3さつ。",
      replyEn: "One for each of us!",
      replyJa: "ひとり 1さつずつ あるね！",
      choices: ["Three.", "Five.", "Two.", "Ten."],
      accept: [["three", "3"]],
      reject: ["not three", "aren't three"],
      visual: "📕📗📘",
    },
    {
      id: "school-sing",
      goalJa: "うたに さそわれたよ。どうする？",
      prompt: "Let's sing a song!",
      promptJa: "いっしょに うたを うたおう！",
      answerHintJa: "うたうなら Yes、やめておくなら No の あとに おれいを つけよう。",
      feedbackEn: "Nice try! Let's sing together! Say: Yes, let's!",
      modelAnswer: "Yes, let's!",
      modelAnswerJa: "うん、うたおう！",
      replyEn: "Ready? One, two, three!",
      replyJa: "いい？ いち、に、さん！",
      choices: ["Yes, let's!", "No, thanks.", "I'm seven.", "Three, please."],
      variants: [{
        phrases: ["no", "not now", "maybe later", "i don't want to", "i do not want to"],
        modelAnswer: "No, thanks.", modelAnswerJa: "ううん、いまは いいよ。",
        replyEn: "OK. You can listen.", replyJa: "いいよ。きいててね。",
      }],
      accept: [["yes", "ok", "okay", "sure", "lets", "yeah"]],
      visual: "🎵",
    },
  ],
};

const zoo: TalkScene = {
  id: "zoo",
  title: "どうぶつえん",
  titleEn: "At the zoo",
  description: "すきな どうぶつを つたえて、おおきさを くらべよう",
  tryItJa: "ねこが すきだと つたえて、あいてにも「あなたは？」と きいてみよう。",
  practice: { exampleEn: "I like cats. How about you?", exampleJa: "ねこが すき。あなたは？" },
  emoji: "🐘",
  background: "/scenes/zoo.svg",
  turns: [
    {
      id: "zoo-like",
      replyVisual: "🐼",
      goalJa: "すきな どうぶつを きめよう",
      prompt: "What animal do you like?",
      promptJa: "どの どうぶつが すき？",
      answerHintJa: "I like の あとに すきな どうぶつの なまえを つけよう。",
      feedbackEn: "Good try! Tell me an animal you like. Say: I like pandas.",
      modelAnswer: "I like pandas.",
      modelAnswerJa: "パンダが すき。",
      replyEn: "I like elephants. Let's go look!",
      replyJa: "わたしは ぞうが すき。みに いこう！",
      choices: ["I like pandas.", "I'm fine.", "I like lions.", "I like giraffes."],
      variants: [
        { phrases: ["lion", "lions"], replyVisual: "🦁", modelAnswer: "I like lions.", modelAnswerJa: "ライオンが すき。", replyEn: "Lions are cool! I like elephants.", replyJa: "ライオンは かっこいいね！ わたしは ぞうが すき。" },
        { phrases: ["giraffe", "giraffes"], replyVisual: "🦒", modelAnswer: "I like giraffes.", modelAnswerJa: "キリンが すき。", replyEn: "Giraffes are tall! I like elephants.", replyJa: "キリンは せが たかいね！ わたしは ぞうが すき。" },
        { phrases: ["elephant", "elephants"], replyVisual: "🐘", modelAnswer: "I like elephants.", modelAnswerJa: "ぞうが すき。", replyEn: "Me too! Let's find one.", replyJa: "わたしも！ さがしに いこう。" },
        ...OTHER_ANIMALS,
      ],
      accept: [["panda", "pandas"]],
      reject: ["don't like", "do not like", "don't love", "do not love", "hate", "not a fan"],
      aiJudge: true,
      visual: "🐼🦁🦒",
    },
    {
      id: "zoo-elephant",
      goalJa: "はなが ながい どうぶつを みつけたよ",
      prompt: "Look! What's this?",
      promptJa: "みて！ これは なあに？",
      answerHintJa: "ぞうは elephant。It's an から はじめてみよう。",
      feedbackEn: "Look at its long trunk! Say: It's an elephant.",
      modelAnswer: "It's an elephant.",
      modelAnswerJa: "ぞうだよ。",
      replyEn: "Look at those ears!",
      replyJa: "あの みみを みて！",
      choices: ["It's an elephant.", "It's a lion.", "It's a monkey.", "It's a giraffe."],
      accept: [["elephant"]],
      reject: ["not", "isn't"],
      visual: "🐘",
    },
    {
      id: "zoo-big",
      goalJa: "ぞうは じぶんより おおきいかな",
      prompt: "Is it big?",
      promptJa: "ぞうは おおきい？",
      answerHintJa: "おおきいと おもったら Yes から はじめよう。",
      feedbackEn: "Close! The elephant is very big. Say: Yes, it is.",
      modelAnswer: "Yes, it is.",
      modelAnswerJa: "うん、おおきいね。",
      replyEn: "It's bigger than our car!",
      replyJa: "うちの くるまより おおきいよ！",
      choices: ["Yes, it is.", "No, it isn't.", "I'm seven.", "Thank you."],
      accept: [["yes", "yeah", "big"]],
      reject: ["not", "isn't", "no", "small", "little"],
      visual: "🐘",
    },
    {
      id: "zoo-bye",
      goalJa: "いっしょに まわった ともだちに あいさつしよう",
      prompt: "That was fun! Bye!",
      promptJa: "たのしかったね！ バイバイ！",
      answerHintJa: "おわかれの あいさつに おれいも つけてみよう。",
      feedbackEn: "Nice try! Wave and say: Bye! Thank you!",
      modelAnswer: "Bye! Thank you!",
      modelAnswerJa: "バイバイ！ ありがとう！",
      replyEn: "Let's come back soon!",
      replyJa: "また いっしょに こようね！",
      choices: ["Bye! Thank you!", "Apples, please.", "It's red.", "I'm eight."],
      accept: [[...BYE, "thank you", "thanks"]],
      visual: "👋",
    },
  ],
};

export const TALK_CHAPTERS = [
  { title: "ともだちと", scenes: [greeting, park, play, zoo] },
  { title: "がっこうで", scenes: [school, borrow, clarify, help] },
  { title: "おでかけ", scenes: [shop, cafe, lost, directions] },
] as const;

export const TALK_SCENES: readonly TalkScene[] = TALK_CHAPTERS.flatMap(({ scenes }) => scenes);

export const getTalkScene = (sceneId: string): TalkScene | undefined =>
  TALK_SCENES.find(({ id }) => id === sceneId);

export const getTalkTurn = (sceneId: string, turnId: string): TalkTurn | undefined =>
  getTalkScene(sceneId)?.turns.find(({ id }) => id === turnId);
