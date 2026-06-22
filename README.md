# Content Materials AI

An AI-powered social content orchestrator. Input a creative concept, pick target platforms (YouTube, Facebook, Instagram), and generate tailored images + structured copy in one click.

Built with React 19 + Express + Vite. Uses Pollinations.ai (Flux) for free image generation and Gemini 2.5 Flash Lite for structured copywriting across 8 platform types.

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
| `npm run build` | Production build to `dist/` |
| `npm run start` | Run production server from `dist/server.cjs` |
| `npm run lint` | Type check via `tsc --noEmit` |
| `npm run clean` | Remove `dist/` |

## Architecture

- **Frontend:** `src/` — React 19, Vite, Tailwind CSS 4, `lucide-react` icons
- **Backend:** `server.ts` — Express, payload limit 10MB
- **Entry:** `src/main.tsx` -> `App.tsx` -> card-based layout with per-card vertical tabs (Compose / Generated / History)
- **Platform schemas:** `src/platformSchemas.ts` — data-driven field definitions for all 8 platform types
- **Theme:** `src/context/ThemeContext.tsx` — dark/light mode toggle via CSS custom properties
- **View on AI Studio:** https://ai.studio/apps/d395cde2-bf31-4984-a160-5a749d292b4a

## Features

- **Per-card vertical tabs** — Compose, Generated, and History tabs per card
- **8 platform types** — YT Shorts, YT Long, FB Reels, FB Picture Post, FB Text Hook, IG Carousel, IG Reels, IG Stories
- **Dynamic schema** — API only receives the schema for selected platforms (faster, more reliable)
- **Copy retry logic** — Exponential backoff on transient 503/429 errors from Gemini
- **Image fallback chain** — Pollinations.ai free Flux generator (no API key needed)
- **Dark/light mode** — Sun/Moon toggle in header, CSS custom property based
- **History** — Per-card session-only generation history (no localStorage)
- **Presets** — Template dropdown with curated prompt + platform combos
- **Aspect ratio picker** — Geometric swatch icons for 1:1, 4:5, 3:4, 9:16, 16:9
