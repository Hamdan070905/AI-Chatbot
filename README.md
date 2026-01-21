# HamGPT Bot

A Next.js + TypeScript app showcasing a unique assistant with Split‑Brain and Knowledge Map UI, provider‑agnostic LLM routing, tool stubs (search/RAG), and a dev key simulator.

## Quick Start

1. Install deps
```
npm install
```

2. Copy env
```
cp .env.example .env.local
```

3. Run dev server
```
npm run dev
```

Open http://localhost:3000

## Dev Key Simulator
- In dev mode, API accepts `HAMGPT_DEV_KEY` and routes to a mock provider so you can build UI and logic without real LLM keys.
- To use real providers later, add your keys and extend `lib/services/llmRouter.ts`.

## Structure
- `app/` Next.js App Router with `api/chat` route
- `components/` UI: `ChatUI`, `SplitBrain`, `KnowledgeMap`
- `lib/services/` prompt, memory, tools, llm router
- `lib/utils/` small helpers (knowledge map)
- `styles/` global styles

## Next Steps
- Add real provider calls (OpenAI/Anthropic) in `llmRouter.ts`
- Implement vector DB + embeddings in `tools.ts` for real RAG
- Persist memory to DB (SQLite/Prisma) instead of in-memory Map
- Stream responses (Server-Sent Events or React Server Components streaming)
