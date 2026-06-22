# Content Materials AI

An AI-powered social content orchestrator. Input a creative concept, pick target platforms (YouTube, Facebook, Instagram), and generate tailored images + structured copy in one click.

Built with React 19 + Express + Vite. Uses Gemini API (Imagen 3 → gemini-2.5-flash-image → Pollinations.ai fallback) for image generation and Gemini 3.5 Flash for copywriting.

## Run Locally

**Prerequisites:** Node.js 18+

1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in `.env.local` to your Gemini API key
3. Run the app:
   `npm run dev`

Open http://localhost:3000.

## Commands

| Command | Description |
|---|---|
| `npm run dev` | Dev server (Express + Vite HMR) |
| `npm run build` | Production build → `dist/` |
| `npm run start` | Run production server from `dist/server.cjs` |
| `npm run lint` | Type check via `tsc --noEmit` |
| `npm run clean` | Remove `dist/` |

## Architecture

- **Frontend:** `src/` — React 19, Vite, Tailwind CSS 4, `lucide-react` icons
- **Backend:** `server.ts` — Express, payload limit 10MB
- **Entry:** `src/main.tsx` → `App.tsx` → card-based layout with per-card vertical tabs (Compose / Generated / History)
- **Platform schemas:** `src/platformSchemas.ts` — data-driven field definitions for all 8 platform types
- **View on AI Studio:** https://ai.studio/apps/d395cde2-bf31-4984-a160-5a749d292b4a
