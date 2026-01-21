"use client";
import React, { useEffect, useMemo, useState } from "react";

export type Session = {
  id: string;
  title: string;
  createdAt: number;
};

type Props = {
  activeId?: string;
  onNew: () => void;
  onSelect: (id: string) => void;
  onRename?: (id: string, title: string) => void;
};

const KEY = "hamgpt:sessions";

export default function Sidebar({ activeId, onNew, onSelect, onRename }: Props) {
  const [q, setQ] = useState("");
  const [sessions, setSessions] = useState<Session[]>([]);
  const logo = process.env.NEXT_PUBLIC_HAMGPT_LOGO || "/hamgpt-custom.svg";

  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    if (raw) setSessions(JSON.parse(raw));
  }, []);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(sessions));
  }, [sessions]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return sessions;
    return sessions.filter((s) => s.title.toLowerCase().includes(query));
  }, [q, sessions]);

  const rename = (id: string) => {
    const title = prompt("Rename chat:")?.trim();
    if (!title) return;
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, title } : s)));
    onRename?.(id, title);
  };

  return (
    <aside className="sidebar">
      <div className="brand">
        <img src={logo} alt="HamGPT" width={28} height={28} />
        <span>HamGPT</span>
      </div>
      <div className="side-controls">
        <button className="btn primary" onClick={onNew}>+ New chat</button>
        <input
          className="search"
          placeholder="Search chats"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="side-list">
        {filtered.map((s) => (
          <div key={s.id} className={`side-item ${activeId === s.id ? "active" : ""}`}>
            <button className="link" onClick={() => onSelect(s.id)} title={s.title}>
              {s.title}
            </button>
            <button className="icon" onClick={() => rename(s.id)} title="Rename">✎</button>
          </div>
        ))}
        {!filtered.length && <div className="muted">No chats yet</div>}
      </div>
      <div className="side-footer">
        <a className="muted" href="#" onClick={(e) => e.preventDefault()}>Settings</a>
      </div>
    </aside>
  );
}

export function upsertSession(id: string, title: string) {
  const raw = localStorage.getItem(KEY);
  const list: Session[] = raw ? JSON.parse(raw) : [];
  const exists = list.find((s) => s.id === id);
  const next = exists
    ? list.map((s) => (s.id === id ? { ...s, title } : s))
    : [{ id, title, createdAt: Date.now() }, ...list].slice(0, 100);
  localStorage.setItem(KEY, JSON.stringify(next));
}
