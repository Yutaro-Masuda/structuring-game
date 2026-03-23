"use client";

import { useState, useEffect, useRef, useCallback } from "react";

type Screen = "home" | "loading" | "game" | "evaluating" | "feedback";
type ProblemType = "structuring" | "verbalization" | "random";
type Difficulty = "easy" | "medium" | "hard";

interface Problem {
  type: string;
  problem: string;
  tip?: string;
}

interface EvalResult {
  score: number;
  modelAnswer: string;
  strengths: string[];
  improvements: string[];
  feedback: string;
}

const DURATION = 5 * 60;

// ---------- small components ----------

function LoadingSpinner({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4 bg-gradient-to-br from-indigo-50 via-white to-violet-50">
      <div className="w-12 h-12 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin" />
      <p className="text-gray-500 font-medium">{label}</p>
    </div>
  );
}

function ScoreBadge({ score }: { score: number }) {
  const colors =
    score >= 8
      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
      : score >= 6
        ? "bg-indigo-100 text-indigo-700 border-indigo-200"
        : score >= 4
          ? "bg-amber-100 text-amber-700 border-amber-200"
          : "bg-red-100 text-red-700 border-red-200";

  const emoji =
    score >= 8 ? "🎉" : score >= 6 ? "😊" : score >= 4 ? "😐" : "😓";

  return (
    <div
      className={`inline-flex items-center gap-2 px-5 py-2 rounded-full border text-3xl font-bold ${colors}`}
    >
      <span>{emoji}</span>
      <span>{score}</span>
      <span className="text-base font-normal opacity-70">/ 10</span>
    </div>
  );
}

function Section({
  title,
  emoji,
  children,
  className = "",
}: {
  title: string;
  emoji: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-5 ${className}`}
    >
      <h3 className="flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
        <span>{emoji}</span>
        {title}
      </h3>
      {children}
    </div>
  );
}

// ---------- main ----------

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [type, setType] = useState<ProblemType>("random");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [answer, setAnswer] = useState("");
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [result, setResult] = useState<EvalResult | null>(null);
  const [showTip, setShowTip] = useState(false);
  const answerRef = useRef("");
  const problemRef = useRef<Problem | null>(null);

  useEffect(() => {
    answerRef.current = answer;
  }, [answer]);
  useEffect(() => {
    problemRef.current = problem;
  }, [problem]);

  // ---------- timer ----------
  useEffect(() => {
    if (screen !== "game") return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(id);
          doEvaluate(problemRef.current, answerRef.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [screen]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- API calls ----------
  const doGenerate = async () => {
    setScreen("loading");
    setAnswer("");
    answerRef.current = "";
    setTimeLeft(DURATION);
    setShowTip(false);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, difficulty }),
      });
      const data: Problem = await res.json();
      setProblem(data);
      problemRef.current = data;
      setScreen("game");
    } catch {
      setScreen("home");
    }
  };

  const doEvaluate = useCallback(
    async (prob: Problem | null, ans: string) => {
      if (!prob) return;
      setScreen("evaluating");
      try {
        const res = await fetch("/api/evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            problem: prob.problem,
            problemType: prob.type,
            answer: ans || "（未回答）",
          }),
        });
        const data: EvalResult = await res.json();
        setResult(data);
        setScreen("feedback");
      } catch {
        setScreen("home");
      }
    },
    []
  );

  const handleSubmit = () => doEvaluate(problem, answer);

  // ---------- derived ----------
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progress = timeLeft / DURATION;
  const timerColor =
    timeLeft > 120
      ? "text-emerald-600"
      : timeLeft > 60
        ? "text-amber-500"
        : "text-red-500";
  const barColor =
    timeLeft > 120
      ? "bg-emerald-500"
      : timeLeft > 60
        ? "bg-amber-500"
        : "bg-red-500";

  // ================== SCREENS ==================

  if (screen === "loading") return <LoadingSpinner label="問題を生成中..." />;
  if (screen === "evaluating") return <LoadingSpinner label="採点中..." />;

  // ---------- HOME ----------
  if (screen === "home") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-violet-50 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <div className="text-5xl mb-3">🧠</div>
            <h1 className="text-2xl font-bold text-gray-900">
              構造化・言語化トレーニング
            </h1>
            <p className="text-gray-500 text-sm leading-relaxed">
              AIが問題を生成し、あなたの回答を採点します。
              <br />
              1回5分。毎日続けて思考力を鍛えよう。
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                問題タイプ
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["structuring", "構造化"],
                    ["verbalization", "言語化"],
                    ["random", "ランダム"],
                  ] as [ProblemType, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => setType(val)}
                    className={`py-2 rounded-xl text-sm font-medium transition-all ${
                      type === val
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-gray-400">
                {type === "structuring" &&
                  "テーマや課題を論理的に整理・分解する問題"}
                {type === "verbalization" &&
                  "概念や本質を端的に言葉にする問題"}
                {type === "random" && "毎回ランダムに出題されます"}
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                難易度
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["easy", "やさしい"],
                    ["medium", "ふつう"],
                    ["hard", "むずかしい"],
                  ] as [Difficulty, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => setDifficulty(val)}
                    className={`py-2 rounded-xl text-sm font-medium transition-all ${
                      difficulty === val
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={doGenerate}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-semibold rounded-2xl shadow-md transition-all text-base"
          >
            ゲームを始める →
          </button>

          <p className="text-center text-xs text-gray-400">
            回答時間：5分 ／ 回答後にAIがフィードバック
          </p>
        </div>
      </div>
    );
  }

  // ---------- GAME ----------
  if (screen === "game" && problem) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-violet-50">
        <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 py-3">
          <div className="max-w-lg mx-auto flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              残り時間
            </span>
            <span className={`text-3xl font-bold tabular-nums ${timerColor}`}>
              {minutes}:{seconds.toString().padStart(2, "0")}
            </span>
            <span className="text-xs text-gray-400 w-16 text-right">
              {Math.round(progress * 100)}%
            </span>
          </div>
          <div className="max-w-lg mx-auto mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${barColor}`}
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>

        <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-full">
                {problem.type}
              </span>
            </div>
            <p className="text-gray-800 leading-relaxed text-[15px]">
              {problem.problem}
            </p>
            {problem.tip && (
              <div className="mt-3">
                <button
                  onClick={() => setShowTip(!showTip)}
                  className="text-xs text-indigo-500 hover:text-indigo-700 font-medium"
                >
                  {showTip ? "▲ ヒントを隠す" : "▼ ヒントを見る"}
                </button>
                {showTip && (
                  <p className="mt-2 text-sm text-gray-500 bg-indigo-50 rounded-xl px-3 py-2">
                    💡 {problem.tip}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              あなたの回答
            </label>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="ここに回答を入力してください..."
              className="w-full h-48 p-3 bg-gray-50 rounded-xl text-[15px] text-gray-800 placeholder-gray-300 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none leading-relaxed"
            />
            <div className="mt-1 text-right text-xs text-gray-400">
              {answer.length} 文字
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={!answer.trim()}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 disabled:text-gray-400 active:scale-95 text-white font-semibold rounded-2xl shadow-md transition-all text-base"
          >
            回答を提出する ✓
          </button>
        </div>
      </div>
    );
  }

  // ---------- FEEDBACK ----------
  if (screen === "feedback" && result && problem) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-violet-50 px-4 py-8">
        <div className="max-w-lg mx-auto space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-center">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              スコア
            </p>
            <ScoreBadge score={result.score} />
          </div>

          <Section title="問題" emoji="📌">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-full">
                {problem.type}
              </span>
            </div>
            <p className="text-gray-700 text-sm leading-relaxed">
              {problem.problem}
            </p>
          </Section>

          <Section title="あなたの回答" emoji="✏️">
            <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
              {answer || "（未回答）"}
            </p>
          </Section>

          <Section title="模範回答" emoji="💡">
            <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
              {result.modelAnswer}
            </p>
          </Section>

          <Section title="フィードバック" emoji="📊">
            {result.strengths.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-semibold text-emerald-700 mb-1.5">
                  ✅ 良い点
                </p>
                <ul className="space-y-1">
                  {result.strengths.map((s, i) => (
                    <li
                      key={i}
                      className="text-sm text-gray-700 flex items-start gap-2"
                    >
                      <span className="text-emerald-500 mt-0.5 shrink-0">•</span>
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {result.improvements.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-semibold text-amber-700 mb-1.5">
                  💬 改善点
                </p>
                <ul className="space-y-1">
                  {result.improvements.map((s, i) => (
                    <li
                      key={i}
                      className="text-sm text-gray-700 flex items-start gap-2"
                    >
                      <span className="text-amber-500 mt-0.5 shrink-0">•</span>
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-3 pt-3 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-500 mb-1.5">
                総評
              </p>
              <p className="text-sm text-gray-700 leading-relaxed">
                {result.feedback}
              </p>
            </div>
          </Section>

          <div className="space-y-3 pb-4">
            <button
              onClick={doGenerate}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-semibold rounded-2xl shadow-md transition-all text-base"
            >
              もう一度やる →
            </button>
            <button
              onClick={() => setScreen("home")}
              className="w-full py-3 bg-white hover:bg-gray-50 active:scale-95 text-gray-600 font-medium rounded-2xl border border-gray-200 transition-all text-sm"
            >
              設定を変えて始める
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
