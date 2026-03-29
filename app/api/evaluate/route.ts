import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";

const MODE_CRITERIA: Record<string, string> = {
  "why-so": `モード：それはなぜ？（Why So — 深掘り5回）
評価基準：
- 各ラウンドで本当に「なぜ」に答えているか（表面的な繰り返しになっていないか）
- ラウンドを重ねるごとに論理的に深くなっているか
- 最終ラウンドで根本原因・本質的な理由に到達しているか
- 論理の一貫性・飛躍がないか`,

  "so-what": `モード：つまりどういうこと？（So What — 本質把握5回）
評価基準：
- 各ラウンドで本当に抽象度が上がっているか（言い換えでなく昇華しているか）
- ラウンドを重ねるごとにより本質的な洞察に近づいているか
- 最終ラウンドで核心を突く一言にたどり着いているか
- 具体と抽象のバランスが取れているか`,

  "5w1h": `モード：5W1H（6つの観点で具体化）
評価基準：
- 各観点（When/Where/Who/What/Why/How）に対して具体的に答えているか
- 全体として整合性があるか（矛盾していないか）
- 最後のHow（どのように）で実行可能な行動レベルに落とし込めているか
- 各観点の回答が互いに補完し合い、全体像を形成しているか`,

  abstraction: `モード：抽象化（共通点を見つけて一言にまとめる）
評価基準：
- 表面的な共通点でなく、本質的・構造的な共通点を見つけているか
- 一言でまとめる力（端的さ）があるか
- 独自性のある視点・切り口か
- 抽象化の粒度が適切か（抽象すぎず具体すぎず）`,
};

export async function POST(req: NextRequest) {
  await connection();

  const { mode, topic, rounds, difficulty, apiKey } = await req.json();
  const client = new Anthropic({
    apiKey: apiKey || process.env.ANTHROPIC_API_KEY,
  });

  const criteria = MODE_CRITERIA[mode] || MODE_CRITERIA["why-so"];

  // Format round chain
  const roundsText = (rounds as { prompt: string; answer: string }[])
    .map(
      (r, i) =>
        `ラウンド${i + 1}:\nQ: ${r.prompt}\nA: ${r.answer || "（未回答）"}`,
    )
    .join("\n\n");

  const totalRounds = rounds.length;

  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 2048,
    system: `あなたは思考力トレーニングの採点者です。回答を公正かつ建設的に評価してください。

${criteria}

難易度：${difficulty}（難易度に応じて採点基準を調整してください）

以下のJSON形式のみで返答してください（他のテキストは不要）：
{
  "score": 1から10の整数,
  "modelAnswer": "このお題に対する模範的な回答の流れ（${totalRounds}ラウンド分の要点を300文字程度で）",
  "strengths": ["良い点1", "良い点2"],
  "improvements": ["改善点1", "改善点2"],
  "roundComments": ["ラウンド1のコメント", "ラウンド2のコメント", ...（各ラウンドに一言ずつ）],
  "feedback": "総評（150文字程度）"
}`,
    messages: [
      {
        role: "user",
        content: `テーマ：${topic}

${roundsText}

採点してください。`,
      },
    ],
  });

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return NextResponse.json(
      { error: "Failed to parse response" },
      { status: 500 },
    );
  }

  const data = JSON.parse(jsonMatch[0]);
  return NextResponse.json(data);
}
