"use client";

import { useState } from "react";
import { GameSession, MODE_CONFIG } from "../../types";

interface Props {
  session: GameSession;
  onRoundSubmit: (answer: string) => void;
  onGameComplete: (answer: string) => void;
}

export default function SoWhatGame({
  session,
  onRoundSubmit,
  onGameComplete,
}: Props) {
  const [currentAnswer, setCurrentAnswer] = useState("");
  const config = MODE_CONFIG["so-what"];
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
      {/* Round history */}
      {session.rounds.length > 0 && (
        <div className="space-y-2">
          {session.rounds.map((round, i) => (
            <details
              key={i}
              className="bg-white/60 rounded-xl border border-gray-100 overflow-hidden"
            >
              <summary className="px-4 py-3 cursor-pointer text-sm text-gray-500 hover:bg-gray-50 flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-5 h-5 bg-violet-100 text-violet-700 text-xs font-bold rounded-full">
                  {i + 1}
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
          <span className="px-2 py-0.5 bg-violet-100 text-violet-700 text-xs font-semibold rounded-full">
            ラウンド {session.currentRound + 1} / {session.totalRounds}
          </span>
          <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-semibold rounded-full">
            {config.emoji} {config.skill}
          </span>
        </div>
        <p className="text-gray-800 leading-relaxed text-[15px] whitespace-pre-wrap">
          {prompt}
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          あなたの回答
        </label>
        <textarea
          value={currentAnswer}
          onChange={(e) => setCurrentAnswer(e.target.value)}
          placeholder={
            session.currentRound === 0
              ? "ここに回答を入力してください..."
              : "一段抽象度を上げて考えてみましょう..."
          }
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
