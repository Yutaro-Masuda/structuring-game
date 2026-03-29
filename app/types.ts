export type Screen =
  | "apikey"
  | "home"
  | "mode-select"
  | "loading"
  | "game"
  | "evaluating"
  | "feedback";

export type GameMode = "why-so" | "so-what" | "5w1h" | "abstraction";
export type Difficulty = "easy" | "medium" | "hard";

export interface RoundEntry {
  prompt: string;
  answer: string;
}

export interface GeneratedTopic {
  mode: GameMode;
  topic: string;
  tip?: string;
  // abstraction mode only
  concepts?: string[];
  abstractionQuestion?: string;
}

export interface EvalResult {
  score: number;
  modelAnswer: string;
  strengths: string[];
  improvements: string[];
  feedback: string;
  roundComments?: string[];
}

export interface GameSession {
  mode: GameMode;
  difficulty: Difficulty;
  topic: GeneratedTopic;
  rounds: RoundEntry[];
  currentRound: number;
  totalRounds: number;
  timeLeft: number;
}

export interface ModeConfig {
  label: string;
  emoji: string;
  description: string;
  skill: string;
  totalRounds: number;
  duration: number;
  getPrompt: (round: number, topic: GeneratedTopic) => string;
}

const FIVE_W1H_PROMPTS = [
  "いつ？（When）— 時間軸で考えてみましょう",
  "どこで？（Where）— 場所・環境の観点から考えてみましょう",
  "誰が？（Who）— 関係者・ステークホルダーを考えてみましょう",
  "何を？（What）— 具体的な対象・内容を考えてみましょう",
  "なぜ？（Why）— 理由・目的を考えてみましょう",
  "どのように？（How）— 具体的な行動・方法に落とし込みましょう",
];

export const MODE_CONFIG: Record<GameMode, ModeConfig> = {
  "why-so": {
    label: "それはなぜ？",
    emoji: "🔍",
    description: "「なぜ？」を5回繰り返して思考に深さを出す",
    skill: "深さ",
    totalRounds: 5,
    duration: 5 * 60,
    getPrompt: (round, topic) =>
      round === 0
        ? `以下のテーマについて、あなたの考えを述べてください。\n\n「${topic.topic}」`
        : "それはなぜ？ — さらに深く理由を掘り下げてください。",
  },
  "so-what": {
    label: "つまりどういうこと？",
    emoji: "🎯",
    description: "「つまり？」を5回繰り返して本質を捉える",
    skill: "高さ",
    totalRounds: 5,
    duration: 5 * 60,
    getPrompt: (round, topic) =>
      round === 0
        ? `以下のテーマについて、あなたの考えを述べてください。\n\n「${topic.topic}」`
        : "つまりどういうこと？ — より本質的に、一段抽象度を上げて言い換えてください。",
  },
  "5w1h": {
    label: "5W1H",
    emoji: "🌐",
    description: "6つの角度から具体化して行動に落とし込む",
    skill: "広さ",
    totalRounds: 6,
    duration: 6 * 60,
    getPrompt: (round, topic) =>
      round === 0
        ? `以下のテーマについて「${FIVE_W1H_PROMPTS[0]}」\n\n「${topic.topic}」`
        : `${FIVE_W1H_PROMPTS[round]}`,
  },
  abstraction: {
    label: "共通点を見つけよう",
    emoji: "🔗",
    description: "無関係に見える概念の共通点を見つけて一言にまとめる",
    skill: "抽象化力",
    totalRounds: 1,
    duration: 5 * 60,
    getPrompt: (_round, topic) =>
      topic.abstractionQuestion || topic.topic,
  },
};
