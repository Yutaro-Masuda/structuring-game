"use client";

import { useState } from "react";
import { GameSession, MODE_CONFIG } from "../../types";

const W1H_LABELS = ["When", "Where", "Who", "What", "Why", "How"];
const W1H_COLORS = [
  "bg-blue-100 text-blue-700",
  "bg-green-100 text-green-700",
  "bg-purple-100 text-purple-700",
  "bg-orange-100 text-orange-700",
  "bg-red-100 text-red-700",
  "bg-emerald-100 text-emerald-700",
];

interface Props {
  session: GameSession;
  onRoundSubmit: (answer: string) => void;
  onGameComplete: (answer: string) => void;
}

export default function FiveW1HGame({
  session,
  onRoundSubmit,
  onGameComplete,
}: Props) {
  const [currentAnswer, setCurrentAnswer] = useState("");
  const config = MODE_CONFIG["5w1h"];
  const prompt = config.getPrompt(session.currentRound, session.topic);
  const isLastRound = session.currentRound >= session.totalRounds - 1;

  const handleSubmit = () => {
    if (!currentAnswer.trim()) return;
    if (isLastRound) {
      onGameComplete(currentAnswer);
    } else {
      onRoundSubmit(currentAnswer);
      setCurrentAnswer("");
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
      {/* Topic reminder */}
      <div className="bg-indigo-50 rounded-xl px-4 py-3 border border-indigo-100">
        <p className="text-xs font-semibold text-indigo-500 mb-1">テーマ</p>
        <p className="text-sm text-indigo-800">{session.topic.topic}</p>
      </div>

      {/* 5W1H progress pills */}
      <div className="flex gap-1.5 flex-wrap">
        {W1H_LABELS.map((label, i) => (
          <span
            key={label}
            className={`px-2.5 py-1 text-xs font-semibold rounded-full transition-all ${
              i < session.currentRound
                ? "bg-gray-200 text-gray-500 line-through"
                : i === session.currentRound
                  ? `${W1H_COLORS[i]} ring-2 ring-offset-1 ring-current`
                  : "bg-gray-100 text-gray-400"
            }`}
          >
            {label}
          </span>
        ))}
      </div>

      {/* Round history */}
      {session.rounds.length > 0 && (
        <div className="space-y-2">
          {session.rounds.map((round, i) => (
            <details
              key={i}
              className="bg-white/60 rounded-xl border border-gray-100 overflow-hidden"
            >
              <summary className="px-4 py-3 cursor-pointer text-sm text-gray-500 hover:bg-gray-50 flex items-center gap-2">
                <span
                  className={`inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold rounded-full ${W1H_COLORS[i]}`}
                >
                  {W1H_LABELS[i]}
                </span>
                <span className="truncate">{round.answer}</span>
              </summary>
              <div className="px-4 pb-3 space-y-2 border-t border-gray-100 pt-3">
                <p className="text-xs font-semibold text-gray-400">
                  {round.prompt}
                </p>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                  {round.answer}
                </p>
              </div>
            </details>
          ))}
        </div>
      )}

      {/* Current round */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center gap-2 mb-3">
          <span
            className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${W1H_COLORS[session.currentRound]}`}
          >
            {W1H_LABELS[session.currentRound]}
          </span>
          <span className="text-xs text-gray-400">
            {session.currentRound + 1} / {session.totalRounds}
          </span>
        </div>
        <p className="text-gray-800 leading-relaxed text-[15px]">{prompt}</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          あなたの回答
        </label>
        <textarea
          value={currentAnswer}
          onChange={(e) => setCurrentAnswer(e.target.value)}
          placeholder={`「${W1H_LABELS[session.currentRound]}」の観点から考えてみましょう...`}
          className="w-full h-36 p-3 bg-gray-50 rounded-xl text-[15px] text-gray-800 placeholder-gray-300 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none leading-relaxed"
        />
        <div className="mt-1 text-right text-xs text-gray-400">
          {currentAnswer.length} 文字
        </div>
      </div>

      <button
        onClick={handleSubmit}
        disabled={!currentAnswer.trim()}
        className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 disabled:text-gray-400 active:scale-95 text-white font-semibold rounded-2xl shadow-md transition-all text-base"
      >
        {isLastRound ? "回答を提出する ✓" : "次のラウンドへ →"}
      </button>
    </div>
  );
}
