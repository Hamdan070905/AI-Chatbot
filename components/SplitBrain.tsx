"use client";
import React from "react";

export default function SplitBrain({ messages }: { messages: { role: string; content: string }[] }) {
  const last = messages.filter((m) => m.role === "assistant").slice(-1)[0];
  if (!last) return <div className="split">No assistant response yet.</div>;
  const parts = last.content.split("---");
  const logical = parts[0] || "";
  const creative = parts[1] || "";
  return (
    <div className="split">
      <div className="half">
        <h3>Logical</h3>
        <pre>{logical}</pre>
      </div>
      <div className="half">
        <h3>Creative</h3>
        <pre>{creative}</pre>
      </div>
    </div>
  );
}
