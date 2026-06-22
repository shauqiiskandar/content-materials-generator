---
tags: [context, project]
last_updated: 2026-06-22
type: context
scope: project
project: content-materials-generator
---

# Project Context

## Tech Stack
- React 19 + Vite 6 + Tailwind CSS 4 (frontend)
- Express + TypeScript (backend)
- npm (package manager)
- tsc --noEmit for type checking (no ESLint/Prettier)

## Architecture
- Monolithic repo: `server.ts` is the Express entrypoint, `src/` is the React frontend
- Per-card tabbed layout: Compose / Generated / History (left vertical rail)
- Platform definitions driven by `src/platformSchemas.ts` — single source of truth for 8 platforms
- Image generation fallback: Imagen 3 → gemini-2.5-flash-image → Pollinations.ai Flux
- Copywriting uses Gemini 3.5 Flash with structured JSON output via responseSchema
- Frontend has no dev dependencies beyond Vite ecosystem

## Known Issues
- `npm run lint` is `tsc --noEmit` only — no ESLint or Prettier configured
- `cyber-grid` CSS class in `index.css` is unused after UI refactor
- DEV_MODE HMR toggle in vite.config.ts (DISABLE_HMR env var) for AI Studio compatibility
- Server binds strictly to `0.0.0.0:3000`
- API payload limit: 10MB

## Conventions
- No commit convention enforced yet
- Components in `src/components/`, platform logic in `src/platformSchemas.ts`
- Use `lucide-react` for icons, Tailwind v4 `@theme` for design tokens
