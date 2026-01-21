type Message = { role: "system" | "user" | "assistant" | "tool"; content: string };
type RouteArgs = { prompt: string; toolResults?: any; messages?: Message[]; model?: string };

export async function routeModel({ prompt, toolResults, messages, model }: RouteArgs): Promise<{ text: string; meta: any }> {
  const provider = process.env.PROVIDER || "mock";
  const isDev = process.env.HAMGPT_MODE === "dev";

  // Simple mock behavior for dev or missing keys
  if (isDev || provider === "mock") {
    const userMsg = getLastUser(messages, prompt) || "";
    const insights = summarizeTools(toolResults);
    const logical = logicalAnswer(userMsg, insights);
    const creative = creativeAnswer(userMsg, insights);
    return {
      text: `${logical}\n\n---\n\n${creative}`,
      meta: { provider: "mock", mode: isDev ? "dev" : "prod", model: model || "mock-logic" }
    };
  }

  // TODO: add real provider routing (OpenAI/Anthropic) based on env keys
  return { text: "Provider routing not configured yet.", meta: { provider } };
}

function getLastUser(messages?: Message[], fallbackPrompt?: string) {
  const last = messages?.slice().reverse().find((m) => m.role === "user");
  if (last) return last.content;
  // Fallback: try to pull last USER: line from prompt
  if (fallbackPrompt) {
    const m = /USER:\s*([^\n]+)/g.exec(fallbackPrompt);
    if (m) return m[1];
  }
  return "";
}

function summarizeTools(toolResults?: any) {
  if (!toolResults) return "";
  const bits: string[] = [];
  if (toolResults.search?.topResults?.length) {
    const t = toolResults.search.topResults[0];
    bits.push(`Top web: ${t.title} (${t.url})`);
  }
  if (toolResults.rag?.chunks?.length) {
    const c = toolResults.rag.chunks[0];
    bits.push(`Doc match from ${c.source}`);
  }
  return bits.join("; ");
}

function logicalAnswer(query: string, insights: string) {
  return [
    "[Logical]",
    `Quick answer: ${shortSolve(query)}`,
    "",
    "Why this matters",
    bullet(`Addresses your request: "${truncate(query, 120)}"`),
    insights ? bullet(`Grounded by tools: ${insights}`) : undefined,
    "",
    "Steps",
    ...numbered(["Interpret the request", "Provide concise result", insights ? "Reference tool findings" : undefined].filter(Boolean) as string[]),
    "",
    "Next",
    bullet("Ask a follow-up or attach files for deeper analysis")
  ].filter(Boolean).join("\n");
}

function creativeAnswer(query: string, insights: string) {
  return [
    "[Creative]",
    `Quick answer: ${stylize(shortSolve(query))}`,
    "",
    "Why this matters",
    bullet("Gives you a memorable, engaging perspective"),
    insights ? bullet(`Hints from tools: ${insights}`) : undefined,
    "",
    "Edge cases",
    bullet("Ambiguous prompts benefit from examples"),
    bullet("If data is missing, I’ll ask clarifying questions")
  ].filter(Boolean).join("\n");
}

function bullet(s: string) { return `- ${s}`; }
function numbered(items: string[]) { return items.map((s, i) => `${i + 1}. ${s}`); }
function truncate(s: string, n: number) { return s.length > n ? s.slice(0, n - 1) + "…" : s; }
function shortSolve(q: string) {
  if (!q) return "Here to help—ask me anything.";
  // very light heuristic
  if (/hello|hi|hey/i.test(q)) return "Hi! How can I help you today?";
  return `Here’s a focused response to: ${truncate(q, 80)}`;
}
function stylize(s: string) { return `✦ ${s} ✦`; }
