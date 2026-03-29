"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Screen,
  GameMode,
  Difficulty,
  GeneratedTopic,
  EvalResult,
  GameSession,
  MODE_CONFIG,
  RoundEntry,
} from "./types";
import WhySoGame from "./components/games/WhySoGame";
import SoWhatGame from "./components/games/SoWhatGame";
import FiveW1HGame from "./components/games/FiveW1HGame";
import AbstractionGame from "./components/games/AbstractionGame";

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
  const [mode, setMode] = useState<GameMode>("why-so");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [session, setSession] = useState<GameSession | null>(null);
  const [result, setResult] = useState<EvalResult | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [apiKeyInput, setApiKeyInput] = useState("");

  // refs for timer access
  const sessionRef = useRef<GameSession | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    const saved = localStorage.getItem("anthropic_api_key");
    if (saved) {
      setApiKey(saved);
    } else {
      setScreen("apikey");
    }
  }, []);

  // ---------- timer ----------
  useEffect(() => {
    if (screen !== "game" || !session) return;
    const id = setInterval(() => {
      setSession((prev) => {
        if (!prev) return prev;
        if (prev.timeLeft <= 1) {
          clearInterval(id);
          // time expired — submit whatever we have
          const s = sessionRef.current;
          if (s) {
            doEvaluate(s);
          }
          return { ...prev, timeLeft: 0 };
        }
        return { ...prev, timeLeft: prev.timeLeft - 1 };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [screen]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- API calls ----------
  const doGenerate = async () => {
    setScreen("loading");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, difficulty, apiKey }),
      });
      const data: GeneratedTopic = await res.json();
      const config = MODE_CONFIG[mode];
      const newSession: GameSession = {
        mode,
        difficulty,
        topic: data,
        rounds: [],
        currentRound: 0,
        totalRounds: config.totalRounds,
        timeLeft: config.duration,
      };
      setSession(newSession);
      sessionRef.current = newSession;
      setScreen("game");
    } catch {
      setScreen("home");
    }
  };

  const doEvaluate = useCallback(
    async (sess: GameSession) => {
      setScreen("evaluating");
      try {
        const res = await fetch("/api/evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: sess.mode,
            topic: sess.topic.topic,
            rounds: sess.rounds,
            difficulty: sess.difficulty,
            apiKey,
          }),
        });
        const data: EvalResult = await res.json();
        setResult(data);
        setScreen("feedback");
      } catch {
        setScreen("home");
      }
    },
    [apiKey],
  );

  const handleRoundSubmit = (answer: string) => {
    setSession((prev) => {
      if (!prev) return prev;
      const config = MODE_CONFIG[prev.mode];
      const prompt = config.getPrompt(prev.currentRound, prev.topic);
      const newRounds: RoundEntry[] = [
        ...prev.rounds,
        { prompt, answer },
      ];
      const updated = {
        ...prev,
        rounds: newRounds,
        currentRound: prev.currentRound + 1,
      };
      sessionRef.current = updated;
      return updated;
    });
  };

  const handleGameComplete = (answer: string) => {
    if (!session) return;
    const config = MODE_CONFIG[session.mode];
    const prompt = config.getPrompt(session.currentRound, session.topic);
    const finalSession: GameSession = {
      ...session,
      rounds: [...session.rounds, { prompt, answer }],
    };
    setSession(finalSession);
    sessionRef.current = finalSession;
    doEvaluate(finalSession);
  };

  // ---------- derived timer values ----------
  const timeLeft = session?.timeLeft ?? 0;
  const totalDuration = session
    ? MODE_CONFIG[session.mode].duration
    : 300;
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progress = timeLeft / totalDuration;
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

  // ---------- API KEY ----------
  if (screen === "apikey") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-violet-50 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <div className="text-5xl mb-3">🔑</div>
            <h1 className="text-2xl font-bold text-gray-900">
              APIキーを設定
            </h1>
            <p className="text-gray-500 text-sm leading-relaxed">
              Anthropic APIキーを入力してください。
              <br />
              キーはこのブラウザにのみ保存されます。
            </p>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Anthropic APIキー
              </label>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="sk-ant-..."
                className="w-full px-4 py-3 bg-gray-50 rounded-xl text-sm text-gray-800 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
              />
            </div>
            <p className="text-xs text-gray-400">
              <a
                href="https://console.anthropic.com/settings/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-500 hover:underline"
              >
                console.anthropic.com
              </a>{" "}
              でAPIキーを取得できます
            </p>
          </div>
          <button
            onClick={() => {
              if (!apiKeyInput.trim()) return;
              localStorage.setItem("anthropic_api_key", apiKeyInput.trim());
              setApiKey(apiKeyInput.trim());
              setScreen("home");
            }}
            disabled={!apiKeyInput.trim()}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 disabled:text-gray-400 active:scale-95 text-white font-semibold rounded-2xl shadow-md transition-all text-base"
          >
            設定して始める →
          </button>
        </div>
      </div>
    );
  }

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
              思考力トレーニング
            </h1>
            <p className="text-gray-500 text-sm leading-relaxed">
              トレーニングモードを選んで、
              <br />
              構造化・言語化のスキルを鍛えよう。
            </p>
          </div>

          <button
            onClick={() => setScreen("mode-select")}
            className="w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-left hover:shadow-md hover:border-indigo-200 transition-all group"
          >
            <div className="flex items-start gap-4">
              <div className="text-3xl">🔍</div>
              <div className="flex-1">
                <h2 className="text-lg font-bold text-gray-900 group-hover:text-indigo-700 transition-colors">
                  具体化トレーニング
                </h2>
                <p className="text-xs font-semibold text-indigo-600 mt-0.5">
                  STEP 1 — 「思いつかない」をなくす
                </p>
                <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                  「なぜ？」「つまり？」「5W1H」で思考に
                  <strong className="text-gray-700">深さ・高さ・広さ</strong>
                  を持たせる
                </p>
                <div className="flex gap-2 mt-3">
                  <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-xs rounded-full">
                    5ラウンド
                  </span>
                  <span className="px-2 py-0.5 bg-violet-50 text-violet-600 text-xs rounded-full">
                    3モード
                  </span>
                </div>
              </div>
              <span className="text-gray-300 group-hover:text-indigo-400 text-xl transition-colors">
                →
              </span>
            </div>
          </button>

          <button
            onClick={() => {
              setMode("abstraction");
              setScreen("mode-select");
            }}
            className="w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-left hover:shadow-md hover:border-amber-200 transition-all group"
          >
            <div className="flex items-start gap-4">
              <div className="text-3xl">🔗</div>
              <div className="flex-1">
                <h2 className="text-lg font-bold text-gray-900 group-hover:text-amber-700 transition-colors">
                  抽象化トレーニング
                </h2>
                <p className="text-xs font-semibold text-amber-600 mt-0.5">
                  STEP 2 — 「まとまらない」をなくす
                </p>
                <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                  無関係に見える概念の
                  <strong className="text-gray-700">共通点を見つけて一言に</strong>
                  まとめる力を鍛える
                </p>
                <div className="flex gap-2 mt-3">
                  <span className="px-2 py-0.5 bg-amber-50 text-amber-600 text-xs rounded-full">
                    1ラウンド
                  </span>
                  <span className="px-2 py-0.5 bg-orange-50 text-orange-600 text-xs rounded-full">
                    抽象化力
                  </span>
                </div>
              </div>
              <span className="text-gray-300 group-hover:text-amber-400 text-xl transition-colors">
                →
              </span>
            </div>
          </button>
        </div>
      </div>
    );
  }

  // ---------- MODE SELECT ----------
  if (screen === "mode-select") {
    const isAbstraction = mode === "abstraction";

    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-violet-50 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <button
              onClick={() => {
                setMode("why-so");
                setScreen("home");
              }}
              className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
            >
              ← 戻る
            </button>
            <div className="text-5xl mb-3">
              {isAbstraction ? "🔗" : "🔍"}
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              {isAbstraction ? "抽象化トレーニング" : "具体化トレーニング"}
            </h1>
            <p className="text-gray-500 text-sm leading-relaxed">
              {isAbstraction
                ? "共通点を見つけて一言にまとめる力を鍛えよう"
                : "トレーニングの種類を選んでください"}
            </p>
          </div>

          {/* Sub-mode selection (only for concretization) */}
          {!isAbstraction && (
            <div className="space-y-3">
              {(
                [
                  ["why-so", "🔍", "それはなぜ？", "深さを鍛える", "「なぜ？」を5回繰り返して理由を深掘り"],
                  ["so-what", "🎯", "つまりどういうこと？", "高さを鍛える", "「つまり？」を5回繰り返して本質を捉える"],
                  ["5w1h", "🌐", "5W1H", "広さを鍛える", "6つの角度から具体化して行動に落とし込む"],
                ] as [GameMode, string, string, string, string][]
              ).map(([val, emoji, label, skill, desc]) => (
                <button
                  key={val}
                  onClick={() => setMode(val)}
                  className={`w-full p-4 rounded-2xl border text-left transition-all ${
                    mode === val
                      ? "bg-indigo-50 border-indigo-300 shadow-sm"
                      : "bg-white border-gray-100 hover:border-gray-200"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{emoji}</span>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">
                          {label}
                        </span>
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs rounded-full">
                          {skill}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-0.5">{desc}</p>
                    </div>
                    {mode === val && (
                      <span className="text-indigo-600 text-lg">✓</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Difficulty */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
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

          <button
            onClick={doGenerate}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-semibold rounded-2xl shadow-md transition-all text-base"
          >
            ゲームを始める →
          </button>

          <p className="text-center text-xs text-gray-400">
            {MODE_CONFIG[mode].totalRounds}ラウンド ／
            {Math.floor(MODE_CONFIG[mode].duration / 60)}分 ／
            回答後にAIがフィードバック
          </p>
        </div>
      </div>
    );
  }

  // ---------- GAME ----------
  if (screen === "game" && session) {
    const config = MODE_CONFIG[session.mode];

    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-violet-50">
        {/* Timer header */}
        <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 py-3">
          <div className="max-w-lg mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-500">
                {config.emoji} {config.label}
              </span>
            </div>
            <span className={`text-3xl font-bold tabular-nums ${timerColor}`}>
              {minutes}:{seconds.toString().padStart(2, "0")}
            </span>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: session.totalRounds }).map((_, i) => (
                <span
                  key={i}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    i < session.currentRound
                      ? "bg-indigo-600"
                      : i === session.currentRound
                        ? "bg-indigo-400 ring-2 ring-indigo-200"
                        : "bg-gray-200"
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="max-w-lg mx-auto mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${barColor}`}
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>

        {/* Game component */}
        {session.mode === "why-so" && (
          <WhySoGame
            session={session}
            onRoundSubmit={handleRoundSubmit}
            onGameComplete={handleGameComplete}
          />
        )}
        {session.mode === "so-what" && (
          <SoWhatGame
            session={session}
            onRoundSubmit={handleRoundSubmit}
            onGameComplete={handleGameComplete}
          />
        )}
        {session.mode === "5w1h" && (
          <FiveW1HGame
            session={session}
            onRoundSubmit={handleRoundSubmit}
            onGameComplete={handleGameComplete}
          />
        )}
        {session.mode === "abstraction" && (
          <AbstractionGame
            session={session}
            onRoundSubmit={handleRoundSubmit}
            onGameComplete={handleGameComplete}
          />
        )}
      </div>
    );
  }

  // ---------- FEEDBACK ----------
  if (screen === "feedback" && result && session) {
    const config = MODE_CONFIG[session.mode];

    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-violet-50 px-4 py-8">
        <div className="max-w-lg mx-auto space-y-4">
          {/* Score */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-center">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
              {config.emoji} {config.label}
            </p>
            <p className="text-xs text-gray-400 mb-3">
              {config.skill}トレーニング
            </p>
            <ScoreBadge score={result.score} />
          </div>

          {/* Topic */}
          <Section title="テーマ" emoji="📌">
            <p className="text-gray-700 text-sm leading-relaxed">
              {session.topic.topic}
            </p>
            {session.topic.concepts && (
              <div className="flex gap-2 mt-2 flex-wrap">
                {session.topic.concepts.map((c, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 bg-amber-50 text-amber-700 text-sm font-medium rounded-full"
                  >
                    {c}
                  </span>
                ))}
              </div>
            )}
          </Section>

          {/* Round-by-round review */}
          <Section title="あなたの回答" emoji="✏️">
            <div className="space-y-3">
              {session.rounds.map((round, i) => (
                <div
                  key={i}
                  className={`${i > 0 ? "pt-3 border-t border-gray-100" : ""}`}
                >
                  <p className="text-xs font-semibold text-indigo-600 mb-1">
                    ラウンド {i + 1}: {round.prompt.split("\n")[0]}
                  </p>
                  <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {round.answer}
                  </p>
                  {result.roundComments && result.roundComments[i] && (
                    <p className="text-xs text-gray-500 mt-1 bg-gray-50 rounded-lg px-3 py-2">
                      💬 {result.roundComments[i]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Section>

          {/* Model answer */}
          <Section title="模範回答" emoji="💡">
            <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
              {result.modelAnswer}
            </p>
          </Section>

          {/* Feedback */}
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
                      <span className="text-emerald-500 mt-0.5 shrink-0">
                        •
                      </span>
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
                      <span className="text-amber-500 mt-0.5 shrink-0">
                        •
                      </span>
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

          {/* Actions */}
          <div className="space-y-3 pb-4">
            <button
              onClick={doGenerate}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-semibold rounded-2xl shadow-md transition-all text-base"
            >
              もう一度やる →
            </button>
            <button
              onClick={() => setScreen("mode-select")}
              className="w-full py-3 bg-white hover:bg-gray-50 active:scale-95 text-gray-600 font-medium rounded-2xl border border-gray-200 transition-all text-sm"
            >
              モードを変えて始める
            </button>
            <button
              onClick={() => setScreen("home")}
              className="w-full py-3 text-gray-400 hover:text-gray-600 text-sm transition-colors"
            >
              ホームに戻る
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
