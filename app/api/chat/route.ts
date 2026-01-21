import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildPrompt } from "@/lib/services/prompt";
import { runTools } from "@/lib/services/tools";
import { getMemory } from "@/lib/services/memory";
import { routeModel } from "@/lib/services/llmRouter";

const BodySchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["system", "user", "assistant", "tool"]),
    content: z.string()
  })),
  model: z.string().optional(),
  persona: z.enum(["teacher", "coder", "researcher", "entertainer"]).optional(),
  tools: z.array(z.enum(["search", "rag", "code", "image"])).optional(),
  deepSearch: z.boolean().optional(),
  attachments: z
    .array(
      z.object({
        name: z.string(),
        type: z.string().optional(),
        contentBase64: z.string().optional(),
        size: z.number().optional()
      })
    )
    .optional(),
  userId: z.string().optional(),
  devKey: z.string().optional()
});

export async function POST(req: NextRequest) {
  try {
    const body = BodySchema.parse(await req.json());

    const isDev = process.env.HAMGPT_MODE === "dev";
    if (isDev && body.devKey !== process.env.HAMGPT_DEV_KEY) {
      return NextResponse.json({ error: "Invalid dev key" }, { status: 401 });
    }

    const memory = await getMemory(body.userId);
    const prompt = await buildPrompt({
      messages: body.messages,
      persona: body.persona,
      memory
    });

    const toolList = new Set<string>(body.tools || []);
    if (body.deepSearch) toolList.add("search");

    const toolResults = toolList.size ? await runTools(prompt, Array.from(toolList) as any, body.attachments) : undefined;

    const result = await routeModel({ prompt, toolResults, messages: body.messages, model: body.model });

    return NextResponse.json({ text: result.text, meta: result.meta });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Unexpected error" }, { status: 400 });
  }
}
