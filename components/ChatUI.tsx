"use client";
import React from "react";
import { useEffect, useState } from "react";
import { buildKM } from "../lib/utils/knowledgeMap";

type Msg = { role: string; content: string };

export default function ChatUI({
  messages,
  onMessagesChange,
  onKnowledgeMapUpdate
}: {
  messages: Msg[];
  onMessagesChange: (m: Msg[]) => void;
  onKnowledgeMapUpdate: (nodes: any[]) => void;
}) {
  const [input, setInput] = useState("");
  const [persona, setPersona] = useState<"teacher" | "coder" | "researcher" | "entertainer" | undefined>("coder");
  const [toolSearch, setToolSearch] = useState(true);
  const [toolRag, setToolRag] = useState(true);
  const [deepSearch, setDeepSearch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<{ name: string; type?: string; size?: number; contentBase64?: string }[]>([]);
  const userId = "demo-user";
  const model = "llm4";

  const onPickFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const arr = Array.from(files);
    const reads = await Promise.all(
      arr.map(
        (f) =>
          new Promise<{ name: string; type?: string; size?: number; contentBase64?: string }>((resolve) => {
            const fr = new FileReader();
            fr.onload = () => resolve({ name: f.name, type: f.type, size: f.size, contentBase64: String(fr.result) });
            fr.readAsDataURL(f);
          })
      )
    );
    setAttachments((prev) => [...prev, ...reads].slice(-6)); // cap to 6
  };

  // hydration-safe detection
  const [mounted, setMounted] = useState(false);
  const [voiceReady, setVoiceReady] = useState(false);
  useEffect(() => {
    setMounted(true);
    const ok = typeof window !== "undefined" && ("webkitSpeechRecognition" in window || "SpeechRecognition" in window);
    setVoiceReady(!!ok);
  }, []);

  const startVoice = () => {
    if (!voiceReady) return;
    // @ts-ignore
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = (e: any) => {
      const text = e.results?.[0]?.[0]?.transcript || "";
      if (text) setInput((v) => (v ? v + " " + text : text));
    };
    rec.start();
  };

  const send = async () => {
    if (!input.trim()) return;
    setError(null);
    const newMessages = [...messages, { role: "user", content: input }];
    onMessagesChange(newMessages);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages,
          model,
          persona,
          tools: [toolSearch ? "search" : undefined, toolRag ? "rag" : undefined].filter(Boolean),
          deepSearch,
          attachments,
          userId,
          devKey: process.env.NEXT_PUBLIC_HAMGPT_DEV_KEY || "hamgpt_dev_12345"
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Request failed");
      const botMsg = { role: "assistant", content: data.text || "(no response)" };
      const updated = [...newMessages, botMsg];
      onMessagesChange(updated);
      onKnowledgeMapUpdate(buildKM(updated));
    } catch (e: any) {
      setError(e?.message || "Unknown error");
      const updated = [...newMessages, { role: "assistant", content: `Error: ${e?.message || e}` }];
      onMessagesChange(updated);
    } finally {
      setBusy(false);
      setAttachments([]);
    }
  };

  return (
    <div>
      <div className="messages">
        {messages.map((m, i) => (
          <div key={i} className={`bubble-row ${m.role} fade-in`}>
            <div className={`bubble ${m.role}`}>{m.content}</div>
          </div>
        ))}
      </div>

      <div className="controls">
        <select value={persona} onChange={(e) => setPersona(e.target.value as any)}>
          <option value="coder">Coder</option>
          <option value="teacher">Teacher</option>
          <option value="researcher">Researcher</option>
          <option value="entertainer">Entertainer</option>
        </select>
        <label>
          <input type="checkbox" checked={toolSearch} onChange={(e) => setToolSearch(e.target.checked)} /> Search
        </label>
        <label>
          <input type="checkbox" checked={toolRag} onChange={(e) => setToolRag(e.target.checked)} /> RAG
        </label>
        <label title="Deep search uses search tool automatically for better recall">
          <input type="checkbox" checked={deepSearch} onChange={(e) => setDeepSearch(e.target.checked)} /> Deep search
        </label>
      </div>

      <div className="inputRow">
        <label className="icon-btn" title="Add attachments">
          <input
            type="file"
            multiple
            accept="image/*,application/pdf,.txt,.md,.doc,.docx,.xls,.xlsx,.csv"
            onChange={(e) => onPickFiles(e.target.files)}
            style={{ display: "none" }}
          />
          <span>＋</span>
        </label>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything..."
          onKeyDown={(e) => {
            if (e.key === "Enter") send();
          }}
        />

        {/* Always render mic button to keep DOM stable; enable once mounted & available */}
        <button key="mic" className="icon-btn" onClick={startVoice} title="Voice input" disabled={!mounted || !voiceReady} aria-hidden={!mounted || !voiceReady} style={!mounted || !voiceReady ? { opacity: 0.4, cursor: "not-allowed" } : undefined}>🎤</button>
        <button key="send" className="send-btn" onClick={send} disabled={busy}>
          {busy ? <span className="dots"><span>.</span><span>.</span><span>.</span></span> : "Send"}
        </button>
      </div>

      {attachments.length > 0 && (
        <div className="attachments">
          {attachments.map((a, i) => (
            <div key={i} className="chip" title={a.name}>
              📎 {a.name}
            </div>
          ))}
        </div>
      )}

      {error && <div className="error">{error}</div>}
    </div>
  );
}
