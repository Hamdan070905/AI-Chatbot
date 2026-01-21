"use client";
import React from "react";

export default function KnowledgeMap({ nodes }: { nodes: any[] }) {
  if (!nodes?.length) return <div>No knowledge map yet.</div>;
  return (
    <ul className="km">
      {nodes.map((n, i) => (
        <li key={i}>
          <strong>{n.label}</strong>
          {n.children?.length ? (
            <ul>
              {n.children.map((c: any, j: number) => (
                <li key={j}>{c.label}</li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
