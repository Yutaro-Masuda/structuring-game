import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";

const DIFFICULTY_GUIDE = {
  easy: "初級：日常的なテーマで、比較的答えやすい問題。",
  medium: "中級：ビジネスや社会的なテーマで、ある程度の思考が必要な問題。",
  hard: "上級：抽象的・複合的なテーマで、深い思考が必要な問題。",
};

const TYPE_GUIDE = {
  structuring:
    "構造化問題：課題・テーマをMECEに整理したり、フレームワークを使って分解する問題。",
  verbalization:
    "言語化問題：抽象的な概念・感情・経験を端的に表現したり、本質を言葉にする問題。",
  random: "構造化か言語化のどちらかをランダムに選んで問題を生成する。",
};

export async function POST(req: NextRequest) {
  await connection();

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const { type, difficulty } = await req.json();

  const typeGuide = TYPE_GUIDE[type as keyof typeof TYPE_GUIDE];
  const diffGuide =
    DIFFICULTY_GUIDE[difficulty as keyof typeof DIFFICULTY_GUIDE];

  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 1024,
    system: `あなたは思考力トレーニングの専門家です。日本語で問題を作成します。
${typeGuide}
${diffGuide}

以下のJSON形式のみで返答してください（他のテキストは不要）：
{
  "type": "構造化" または "言語化",
  "problem": "問題文（具体的で実践的な内容、150文字以内）",
  "tip": "考え方のヒント（50文字以内）"
}`,
    messages: [
      {
        role: "user",
        content: "問題を1つ生成してください。",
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
