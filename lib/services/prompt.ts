type BuildArgs = {
  messages: { role: "system" | "user" | "assistant" | "tool"; content: string }[];
  persona?: "teacher" | "coder" | "researcher" | "entertainer";
  memory?: any;
};

const CORE_SYSTEM = `You are HamGPT: a fast, witty, expert-grade assistant.
Priorities: correctness > clarity > completeness > speed.
Voice: confident, concise, helpful, a dash of Grok-like wit.
Always structure replies: Quick answer; Why this matters; Steps/Code; Edge cases; Next.
`;

export async function buildPrompt({ messages, persona, memory }: BuildArgs): Promise<string> {
  const personaHint = persona ? `Persona: ${persona}.` : "";
  const memoryHint = memory ? `Known prefs: ${JSON.stringify(memory).slice(0, 300)}...` : "";
  const history = messages
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n");
  return [CORE_SYSTEM, personaHint, memoryHint, "\nConversation:\n", history].join("\n");
}
