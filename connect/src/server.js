import express from 'express';
import {
  BASE_URL,
  BIND_HOST,
  OPEN_BROWSER,
  PORT,
  PUBLIC_DIR
} from './config.js';

console.log(`[boot] starting Digital Client Services on ${BIND_HOST}:${PORT}`);
console.log(`[boot] public URL: ${BASE_URL}`);

const app = express();
app.disable('x-powered-by');

// Bind ASAP so Render detects an open port before heavier MCP imports finish.
app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true, version: 'oauth-transport-v2' });
});

const server = app.listen(PORT, BIND_HOST, () => {
  console.log(`[boot] listening on ${BIND_HOST}:${PORT}`);
});

server.on('error', (err) => {
  console.error('[boot] listen failed:', err);
  process.exit(1);
});

async function loadApp() {
  const { default: open } = await import('open');
  const { MCP_TARGETS } = await import('./config.js');
  const { mcpManager } = await import('./mcp-manager.js');

  app.use(express.json());
  app.use(express.static(PUBLIC_DIR));

  function htmlPage(title, body) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <style>
    :root { color-scheme: light; }
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center;
      font-family: "Segoe UI", system-ui, sans-serif;
      background: linear-gradient(160deg, #0f1c24 0%, #163a3f 50%, #1b2a33 100%);
      color: #e8f2f0; padding: 2rem;
    }
    .card {
      max-width: 28rem; text-align: center;
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 1rem; padding: 2rem 1.5rem;
      backdrop-filter: blur(8px);
    }
    h1 { font-size: 1.35rem; margin: 0 0 0.75rem; font-weight: 650; }
    p { margin: 0; opacity: 0.85; line-height: 1.5; }
    a { color: #7ad4c4; }
  </style>
</head>
<body><div class="card">${body}</div>
<script>
  setTimeout(() => { window.location.href = '/'; }, 1200);
</script>
</body></html>`;
  }

  app.get('/api/status', (_req, res) => {
    res.json(mcpManager.getStatus());
  });

  app.post('/api/connect', async (_req, res) => {
    try {
      const result = await mcpManager.beginConnect();
      res.json(result);
    } catch (err) {
      console.error('[api/connect]', err);
      res.status(500).json({
        error: err.message || 'Connect failed',
        status: mcpManager.getStatus()
      });
    }
  });

  app.post('/api/disconnect', async (_req, res) => {
    try {
      const status = await mcpManager.disconnect();
      res.json({ ok: true, status });
    } catch (err) {
      console.error('[api/disconnect]', err);
      res.status(500).json({ error: err.message || 'Disconnect failed' });
    }
  });

  app.get('/api/organizations', async (_req, res) => {
    try {
      const data = await mcpManager.listOrganizations();
      res.json(data);
    } catch (err) {
      const status = err.status || 500;
      console.error('[api/organizations]', err);
      res.status(status).json({ error: err.message || 'Failed to list organizations' });
    }
  });

  app.get('/api/projects', async (req, res) => {
    try {
      const organizationId = String(req.query.organization_id || '').trim();
      const data = await mcpManager.listProjects(organizationId);
      res.json(data);
    } catch (err) {
      const status = err.status || 500;
      console.error('[api/projects]', err);
      res.status(status).json({ error: err.message || 'Failed to list projects' });
    }
  });

  async function handleOAuthCallback(req, res, kind) {
    try {
      const code = req.query.code ? String(req.query.code) : '';
      const error = req.query.error ? String(req.query.error) : '';
      const state = req.query.state ? String(req.query.state) : '';

      if (error) {
        const desc = req.query.error_description
          ? String(req.query.error_description)
          : '';
        return res
          .status(400)
          .send(
            htmlPage(
              'Authorization failed',
              `<h1>Authorization failed</h1><p>${error}${desc ? `: ${desc}` : ''}</p><p><a href="/">Return to app</a></p>`
            )
          );
      }

      if (!code) {
        return res
          .status(400)
          .send(
            htmlPage(
              'Missing code',
              `<h1>Missing authorization code</h1><p><a href="/">Return to app</a></p>`
            )
          );
      }

      const mcpId = mcpManager.resolvePendingForCallback(kind, state);
      console.log(`[oauth/${kind}] callback state=${state || '(none)'} → mcpId=${mcpId || '(none)'}`);

      if (!mcpId) {
        return res
          .status(400)
          .send(
            htmlPage(
              'No pending auth',
              `<h1>No pending ${kind} authorization</h1><p><a href="/">Return to app</a></p>`
            )
          );
      }

      const result = await mcpManager.finishOAuth(mcpId, code);

      if (!result.done && result.redirectUrl) {
        console.log(`[oauth] Continuing with ${result.label}…`);
        return res.redirect(result.redirectUrl);
      }

      return res.redirect('/?connected=1');
    } catch (err) {
      console.error(`[oauth/${kind}]`, err);
      const message = err?.message || String(err);
      return res
        .status(500)
        .send(
          htmlPage(
            'OAuth error',
            `<h1>OAuth error</h1><p>${message}</p><p><a href="/">Back to Digital Client Services</a> — click Disconnect, then Connect again.</p>`
          )
        );
    }
  }

  app.get('/oauth/callback', (req, res) => handleOAuthCallback(req, res, 'loomi'));
  app.get('/oauth/glean/callback', (req, res) => handleOAuthCallback(req, res, 'glean'));

  app.get('/', (_req, res) => {
    res.sendFile('index.html', { root: PUBLIC_DIR });
  });

  // Express 4-compatible fallback (avoid bare "*" which breaks on newer routers)
  app.use((req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD') {
      return res.sendFile('index.html', { root: PUBLIC_DIR });
    }
    return next();
  });

  console.log(
    '[boot] MCP targets:',
    MCP_TARGETS.map((t) => `${t.label} → ${t.url}`).join(', ')
  );
  console.log(
    '[boot] OAuth redirect URIs:',
    MCP_TARGETS.map((t) => `${t.id}: ${t.redirectUri}`).join(' | ')
  );

  mcpManager.softReconnectAll().catch((err) => {
    console.warn('Background MCP reconnect failed:', err.message || err);
  });

  if (OPEN_BROWSER) {
    try {
      await open(BASE_URL);
    } catch (err) {
      console.warn('Could not open browser:', err.message);
    }
  }
}

loadApp().catch((err) => {
  console.error('[boot] Failed to load application routes:', err);
  process.exit(1);
});
