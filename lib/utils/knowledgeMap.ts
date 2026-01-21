export function buildKM(messages: { role: string; content: string }[]) {
  const topics = new Map<string, number>();
  for (const m of messages) {
    const words = m.content.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    for (const w of words) topics.set(w, (topics.get(w) || 0) + 1);
  }
  const top = [...topics.entries()]
    .filter(([w]) => w.length > 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label]) => ({ label, children: [] as any[] }));
  // naive grouping
  return top.map((t) => ({ ...t, children: top.filter((x) => x.label !== t.label).slice(0, 3) }));
}
