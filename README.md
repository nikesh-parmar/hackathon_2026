# Client Services Agent

Bloomreach client-facing app that shows a client's Engagement setup: what data they collect, how it maps to the standard schema, and what is defined but unused.

Phase 1 uses a validated mock snapshot fixture. No live MCP calls yet.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — redirects to `/performance/data-setup`.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Next.js development server |
| `npm run build` | Production build |
| `npm start` | Run production server (`next start` — requires a prior build) |

## Render

Web service settings:

| Setting | Value |
| --- | --- |
| **Build command** | `npm install && npm run build` |
| **Start command** | `npm start` |

`npm start` alone is not enough — Next.js needs `.next` from `next build`. A `render.yaml` in the repo sets these commands automatically when using a Blueprint.

## Structure

- `app/` — App Router pages (four pillars; only Performance → Current Data Setup is fully built)
- `components/` — shell, data-setup sections, provenance tooltip, shadcn-style UI
- `lib/types/snapshot.ts` — snapshot types (source of truth)
- `lib/data/get-snapshot.ts` — data-access layer (fixture today; swap for Loomi later)
- `lib/data/fixtures/snapshot.sample.json` — anonymised retail fixture
- `lib/derive/` — pure derived summaries
- `connect/` — earlier local MCP connect + project picker (Express)

## Brand tokens

Defined in `app/globals.css`:

- Yellow `#F5DF0F` — header / structure
- Ink `#14213D` — text
- Page `#F4F5F7` — background
- Status greens / ambers / reds — never brand yellow
