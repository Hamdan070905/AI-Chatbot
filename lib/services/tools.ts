import type { ParseResult } from "papaparse";

type Attachment = { name: string; type?: string; size?: number; contentBase64?: string };

export async function runTools(
  prompt: string,
  tools: ("search" | "rag" | "code" | "image")[],
  attachments?: Attachment[]
) {
  const results: Record<string, any> = {};
  for (const t of tools) {
    if (t === "search") results.search = await simpleSearch(prompt);
    if (t === "rag") results.rag = await simpleRag(prompt, attachments || []);
    if (t === "code") results.code = await fakeCode(prompt);
    if (t === "image") results.image = await fakeImage(prompt);
  }
  return results;
}

async function simpleSearch(q: string) {
  // Placeholder: in production, integrate a real web search API.
  return { topResults: [{ title: "Example", url: "https://example.com", snippet: q.slice(0, 120) }] };
}

async function simpleRag(query: string, attachments: Attachment[]) {
  const texts: { source: string; text: string }[] = [];
  for (const a of attachments) {
    const parsed = await parseAttachment(a);
    if (parsed) texts.push({ source: a.name, text: parsed });
  }
  const chunks = chunkTexts(texts, 800, 120);
  const ranked = rankByKeyword(query, chunks).slice(0, 8);
  return { chunks: ranked };
}

async function fakeCode(q: string) {
  return { output: `// simulated code run for: ${q.slice(0, 80)}` };
}

async function fakeImage(q: string) {
  return { description: `No image OCR configured; received ${q.slice(0, 60)}...` };
}

// --- helpers ---
function dataUrlToBuffer(dataUrl?: string): { mime: string; buffer: Buffer } | null {
  if (!dataUrl || !dataUrl.startsWith("data:")) return null;
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return null;
  const header = dataUrl.slice(5, comma); // e.g. "application/pdf;base64"
  const mime = header.split(";")[0] || "application/octet-stream";
  const base64 = dataUrl.slice(comma + 1);
  return { mime, buffer: Buffer.from(base64, "base64") };
}

async function parseAttachment(a: Attachment): Promise<string | null> {
  const byMime = a.type || "";
  const data = dataUrlToBuffer(a.contentBase64);
  if (!data) return null;
  const { mime, buffer } = data;
  const useMime = byMime || mime;

  try {
    if (useMime === "application/pdf" || a.name.toLowerCase().endsWith(".pdf")) {
      const pdfParse = (await import("pdf-parse")).default as any;
      const res = await pdfParse(buffer);
      return String(res?.text || "").trim() || null;
    }
    if (
      useMime.includes("wordprocessingml.document") ||
      a.name.toLowerCase().endsWith(".docx")
    ) {
      const mammoth = await import("mammoth");
      const res = await mammoth.extractRawText({ buffer });
      return String(res?.value || "").trim() || null;
    }
    if (useMime.includes("csv") || a.name.toLowerCase().endsWith(".csv")) {
      const Papa = (await import("papaparse")).default;
      const text = buffer.toString("utf8");
      const parsed: ParseResult<any> = Papa.parse(text, { header: false });
      const rows = (parsed.data as any[][]).map((r) => r.join(", ")).join("\n");
      return rows;
    }
    if (
      useMime.startsWith("text/") ||
      a.name.toLowerCase().endsWith(".txt") ||
      a.name.toLowerCase().endsWith(".md")
    ) {
      return buffer.toString("utf8");
    }
  } catch (e) {
    return `Failed to parse ${a.name}: ${String((e as any)?.message || e)}`;
  }
  // images or others: not parsed
  return null;
}

function chunkTexts(items: { source: string; text: string }[], size = 800, overlap = 120) {
  const chunks: { source: string; text: string }[] = [];
  for (const it of items) {
    const t = it.text;
    for (let i = 0; i < t.length; i += size - overlap) {
      chunks.push({ source: it.source, text: t.slice(i, i + size) });
      if (i + size >= t.length) break;
    }
  }
  return chunks;
}

function rankByKeyword(query: string, chunks: { source: string; text: string }[]) {
  const q = tokenize(query);
  return chunks
    .map((c) => ({
      ...c,
      score: intersectionSize(q, tokenize(c.text)) / (q.size || 1)
    }))
    .sort((a, b) => b.score - a.score);
}

function tokenize(s: string) {
  const set = new Set<string>();
  for (const w of s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)) {
    if (w.length > 2) set.add(w);
  }
  return set;
}

function intersectionSize(a: Set<string>, b: Set<string>) {
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return n;
}
