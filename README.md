# Digital Client Services

Local Bloomreach web app whose job is **MCP connection + project selection**.

Read-only: this app never creates or edits Engagement assets.

## Quick start

```bash
npm install
npm start
```

Open [http://localhost:3847](http://localhost:3847). Click **Connect**, complete Bloomreach SSO for each Loomi region, then Glean. Pick an organization and project.

## Scripts

| Script | Description |
| --- | --- |
| `npm start` | Run the app |
| `npm run dev` | Run with `--watch` |

## Environment

Copy `.env.example` to `.env` if you need overrides. Defaults:

| Variable | Default |
| --- | --- |
| `LOOMI_MCP_URLS` | `https://eu.connect.loomi.ai/mcp,https://uk.connect.loomi.ai/mcp` |
| `GLEAN_MCP_URL` | `https://bloomreach-be.glean.com/mcp/default` |
| `PORT` | `3847` (Render sets this) |
| `BASE_URL` | Public origin for OAuth callbacks (defaults to `RENDER_EXTERNAL_URL` on Render) |

The HTTP server always binds `0.0.0.0:$PORT` (required by Render). Do not set `HOST=localhost` in Render env vars.

OAuth callbacks (local):

- Loomi: `http://localhost:3847/oauth/callback`
- Glean: `http://localhost:3847/oauth/glean/callback`

On Render, callbacks use your `https://….onrender.com` origin.

Tokens are stored under `.data/` (gitignored). **Disconnect** clears them.

## Render

Web service settings:

- **Build command:** `npm install`
- **Start command:** `npm start`
- Branch with this app (usually `main`)

The app binds `0.0.0.0:$PORT` on Render and uses `RENDER_EXTERNAL_URL` for OAuth redirect URIs. Note: `.data/` is ephemeral unless you attach a persistent disk.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/status` | Connection status |
| `POST` | `/api/connect` | Start / continue MCP OAuth sequence |
| `POST` | `/api/disconnect` | Clear tokens and disconnect |
| `GET` | `/api/organizations` | Loomi `list_cloud_organizations` |
| `GET` | `/api/projects?organization_id=…` | Loomi `list_projects` |

## Stack

Node.js 18+ (ESM), Express, static UI in `public/`, MCP via `@modelcontextprotocol/sdk` (Streamable HTTP + OAuth).
