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

## Deploy to Vercel

1. Install Vercel CLI:
   `npm i -g vercel`
2. Authenticate:
   `vercel login`
3. Deploy:
   `vercel deploy` (preview) or `vercel deploy --prod` (production)

The Vercel deployment uses:
- **Static frontend** — Vite build output served from `dist/`
- **Serverless API** — `api/generate.ts` and `api/health.ts` run as Vercel functions

Set `GEMINI_API_KEY` as an environment variable in the Vercel dashboard (Settings → Environment Variables).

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
- **Backend (local):** `server.ts` — Express, helmet, rate limiting, payload limit 1MB
- **Backend (Vercel):** `api/generate.ts` — Serverless function with same validation logic
- **Entry:** `src/main.tsx` -> `App.tsx` -> card-based layout with per-card vertical tabs (Compose / Generated / History)
- **Platform schemas:** `src/platformSchemas.ts` — data-driven field definitions for all 8 platform types
- **Theme:** `src/context/ThemeContext.tsx` — dark/light mode toggle via CSS custom properties
- **View on AI Studio:** https://ai.studio/apps/d395cde2-bf31-4984-a160-5a749d292b4a

## Security

- **Helmet** — CSP, HSTS, X-Frame-Options, X-Content-Type-Options, referrer-policy
- **Rate limiting** — 10 req/min on generate, 200 req/15min general API
- **Input validation** — Prompt max 5000 chars, platform ID whitelist, aspect ratio whitelist
- **Error sanitization** — Internal error messages not exposed to client
- **Payload limit** — 1MB max request body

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
