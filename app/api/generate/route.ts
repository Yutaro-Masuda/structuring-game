import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";

const DIFFICULTY_GUIDE = {
  easy: "初級：日常的なテーマで、比較的答えやすい内容。",
  medium: "中級：ビジネスや社会的なテーマで、ある程度の思考が必要な内容。",
  hard: "上級：抽象的・複合的なテーマで、深い思考が必要な内容。",
};

const MODE_PROMPTS: Record<string, string> = {
  "why-so": `あなたは思考力トレーニングの専門家です。「それはなぜ？」トレーニング用のテーマを生成します。
ユーザーが自分の意見を述べ、その後「なぜ？」を5回繰り返して理由を深掘りするための、議論しやすい主張・意見・テーマを1つ作成してください。
テーマは一文で、断定的な意見や主張の形にしてください（例：「リモートワークは従来のオフィス勤務より生産性が高い」）。

以下のJSON形式のみで返答してください：
{
  "mode": "why-so",
  "topic": "テーマ文（断定的な主張、80文字以内）",
  "tip": "考え方のヒント（50文字以内）"
}`,

  "so-what": `あなたは思考力トレーニングの専門家です。「つまりどういうこと？」トレーニング用のテーマを生成します。
ユーザーが具体的な事象を観察し、「つまりどういうこと？」を5回繰り返して本質に迫るための、具体的な事象・データ・出来事を1つ作成してください。
テーマは具体的な事実や現象の形にしてください（例：「コンビニの新商品の半数以上が3ヶ月以内に棚から消える」）。

以下のJSON形式のみで返答してください：
{
  "mode": "so-what",
  "topic": "具体的な事象・現象（80文字以内）",
  "tip": "考え方のヒント（50文字以内）"
}`,

  "5w1h": `あなたは思考力トレーニングの専門家です。「5W1H」トレーニング用のテーマを生成します。
ユーザーが「いつ・どこで・誰が・何を・なぜ・どのように」の6つの観点で具体化するための、実践的なテーマ・状況を1つ作成してください。
テーマは計画や課題の形にしてください（例：「地方の商店街を活性化させるプロジェクト」）。

以下のJSON形式のみで返答してください：
{
  "mode": "5w1h",
  "topic": "テーマ・状況（80文字以内）",
  "tip": "考え方のヒント（50文字以内）"
}`,

  abstraction: `あなたは思考力トレーニングの専門家です。「抽象化」トレーニング用のお題を生成します。
一見無関係に見える2〜3つの概念を提示し、ユーザーがその共通点を見つけて一言でまとめるお題を作成してください。
概念は具体的で身近なものを選び、意外性のある組み合わせにしてください（例：「会社」と「プロ野球」）。

以下のJSON形式のみで返答してください：
{
  "mode": "abstraction",
  "topic": "抽象化のお題（概念をまとめた説明、80文字以内）",
  "concepts": ["概念1", "概念2", "概念3（任意）"],
  "abstractionQuestion": "「○○」と「○○」に共通することは何でしょうか？共通点を見つけて一言でまとめてください。",
  "tip": "考え方のヒント（50文字以内）"
}`,
};

export async function POST(req: NextRequest) {
  await connection();

  const { mode, difficulty, apiKey } = await req.json();
  const client = new Anthropic({
    apiKey: apiKey || process.env.ANTHROPIC_API_KEY,
  });

  const modePrompt = MODE_PROMPTS[mode] || MODE_PROMPTS["why-so"];
  const diffGuide =
    DIFFICULTY_GUIDE[difficulty as keyof typeof DIFFICULTY_GUIDE] ||
    DIFFICULTY_GUIDE.medium;

  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 1024,
    system: `${modePrompt}\n\n難易度：${diffGuide}`,
    messages: [
      {
        role: "user",
        content: "お題を1つ生成してください。",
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
