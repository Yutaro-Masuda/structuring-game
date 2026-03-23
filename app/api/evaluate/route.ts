import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";

export async function POST(req: NextRequest) {
  await connection();

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const { problem, problemType, answer } = await req.json();

  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 2048,
    system: `あなたは思考力トレーニングの採点者です。回答を公正かつ建設的に評価してください。

採点基準：
- 構造化問題：論理的整理・MECE・フレームワーク活用・具体性
- 言語化問題：端的さ・本質の把握・わかりやすさ・独自の表現

以下のJSON形式のみで返答してください（他のテキストは不要）：
{
  "score": 1から10の整数,
  "modelAnswer": "模範回答（具体的で学習になる内容、250文字程度）",
  "strengths": ["良い点1", "良い点2"],
  "improvements": ["改善点1", "改善点2"],
  "feedback": "総評（150文字程度）"
}`,
    messages: [
      {
        role: "user",
        content: `問題タイプ：${problemType}

問題文：
${problem}

ユーザーの回答：
${answer || "（未回答）"}

採点してください。`,
      },
    ],
  });

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return NextResponse.json({ error: "Failed to parse response" }, { status: 500 });
  }

  const data = JSON.parse(jsonMatch[0]);
  return NextResponse.json(data);
}
