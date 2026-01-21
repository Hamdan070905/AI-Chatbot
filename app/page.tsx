"use client";
import React, { useEffect, useState } from "react";
import ChatUI from "@/components/ChatUI";
import { upsertSession } from "@/components/Sidebar";
import { v4 as uuid } from "uuid";

export default function Home() {
  const [activeId, setActiveId] = useState<string>("");
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);

  // initialize a session
  useEffect(() => {
    if (!activeId) {
      const id = uuid();
      setActiveId(id);
      upsertSession(id, "New chat");
    }
  }, [activeId]);

  const onNew = () => {
    const id = uuid();
    setActiveId(id);
    setMessages([]);
    upsertSession(id, "New chat");
  };

  const onSelect = (id: string) => {
    setActiveId(id);
    // load messages per session from localStorage
    const raw = localStorage.getItem(`hamgpt:session:${id}`);
    setMessages(raw ? JSON.parse(raw) : []);
  };

  const onMessagesChange = (m: { role: string; content: string }[]) => {
    setMessages(m);
    localStorage.setItem(`hamgpt:session:${activeId}`, JSON.stringify(m));
    // Title auto from first user message
    const first = m.find((x) => x.role === "user");
    if (first) upsertSession(activeId, first.content.slice(0, 32));
  };

  return (
    <div className="glass-shell">
      <div className="glass-container">
        <div className="glass-header">HamGPT</div>
        <div className="panel" style={{border:"none", background:"transparent", padding:16}}>
          <ChatUI
            messages={messages}
            onMessagesChange={onMessagesChange}
            onKnowledgeMapUpdate={() => {}}
          />
        </div>
      </div>
    </div>
  );
}
