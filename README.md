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
| `PORT` | `3847` |
| `HOST` | `localhost` |

OAuth callbacks:

- Loomi: `http://localhost:3847/oauth/callback`
- Glean: `http://localhost:3847/oauth/glean/callback`

Tokens are stored under `.data/` (gitignored). **Disconnect** clears them.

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
