"use client";

import { useState } from "react";
import { GameSession, MODE_CONFIG } from "../../types";

interface Props {
  session: GameSession;
  onRoundSubmit: (answer: string) => void;
  onGameComplete: (answer: string) => void;
}

export default function AbstractionGame({
  session,
  onRoundSubmit: _onRoundSubmit,
  onGameComplete,
}: Props) {
  const [currentAnswer, setCurrentAnswer] = useState("");
  const config = MODE_CONFIG["abstraction"];

  const handleSubmit = () => {
    if (!currentAnswer.trim()) return;
    onGameComplete(currentAnswer);
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
      {/* Concept cards */}
      {session.topic.concepts && session.topic.concepts.length > 0 && (
        <div className="flex gap-3 justify-center flex-wrap">
          {session.topic.concepts.map((concept, i) => (
            <div
              key={i}
              className="px-5 py-3 bg-white rounded-2xl shadow-sm border border-gray-100 text-center"
            >
              <p className="text-lg font-bold text-gray-800">{concept}</p>
            </div>
          ))}
          {session.topic.concepts.length > 1 && (
            <div className="flex items-center">
              <span className="text-2xl text-gray-300 font-bold">=?</span>
            </div>
          )}
        </div>
      )}

      {/* Question */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center gap-2 mb-3">
          <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-semibold rounded-full">
            {config.emoji} {config.skill}
          </span>
        </div>
        <p className="text-gray-800 leading-relaxed text-[15px]">
          {session.topic.abstractionQuestion || session.topic.topic}
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          あなたの回答
        </label>
        <textarea
          value={currentAnswer}
          onChange={(e) => setCurrentAnswer(e.target.value)}
          placeholder="共通点を見つけて、一言でまとめてみましょう..."
          className="w-full h-48 p-3 bg-gray-50 rounded-xl text-[15px] text-gray-800 placeholder-gray-300 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none leading-relaxed"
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
        回答を提出する ✓
      </button>
    </div>
  );
}
