import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { UnauthorizedError } from '@modelcontextprotocol/sdk/client/auth.js';
import { MCP_TARGETS } from './config.js';
import { FileOAuthClientProvider } from './oauth-provider.js';
import { tokenStore } from './token-store.js';

function parseToolPayload(result) {
  if (!result) return null;
  if (result.structuredContent != null) return result.structuredContent;

  const texts = (result.content || [])
    .filter((c) => c.type === 'text' && typeof c.text === 'string')
    .map((c) => c.text);

  if (texts.length === 0) return result;

  const joined = texts.join('\n').trim();
  try {
    return JSON.parse(joined);
  } catch {
    return { text: joined };
  }
}

export class McpManager {
  constructor() {
    /** @type {Map<string, { target: object, client: Client|null, transport: StreamableHTTPClientTransport|null, provider: FileOAuthClientProvider|null, connected: boolean, error: string|null }>} */
    this.sessions = new Map();
    /** @type {Map<string, { transport: StreamableHTTPClientTransport, provider: FileOAuthClientProvider }>} */
    this.pendingAuth = new Map();
    /** @type {Map<string, string>} orgId -> mcpId */
    this.orgSource = new Map();

    for (const target of MCP_TARGETS) {
      this.sessions.set(target.id, {
        target,
        client: null,
        transport: null,
        provider: null,
        connected: false,
        error: null
      });
    }
  }

  getTargets() {
    return MCP_TARGETS.slice().sort((a, b) => a.order - b.order);
  }

  getStatus() {
    const connections = this.getTargets().map((target) => {
      const session = this.sessions.get(target.id);
      const hasTokens = Boolean(tokenStore.loadTokens(target.id)?.access_token);
      return {
        id: target.id,
        kind: target.kind,
        label: target.label,
        region: target.region,
        url: target.url,
        connected: Boolean(session?.connected),
        hasTokens,
        error: session?.error || null
      };
    });

    const loomiConnected = connections
      .filter((c) => c.kind === 'loomi')
      .every((c) => c.connected);
    const gleanConnected = connections
      .filter((c) => c.kind === 'glean')
      .every((c) => c.connected);
    const allConnected = connections.every((c) => c.connected);
    const anyConnected = connections.some((c) => c.connected);
    const pending = [...this.pendingAuth.keys()];

    return {
      connected: allConnected,
      loomiConnected,
      gleanConnected,
      anyConnected,
      pendingAuth: pending,
      connections
    };
  }

  async softReconnectAll() {
    for (const target of this.getTargets()) {
      if (!tokenStore.loadTokens(target.id)?.access_token) continue;
      try {
        await this.#connectTarget(target.id, { allowRedirect: false });
      } catch (err) {
        const session = this.sessions.get(target.id);
        if (session) {
          session.connected = false;
          session.error =
            err instanceof UnauthorizedError
              ? 'Session expired — reconnect required'
              : err.message || String(err);
        }
      }
    }
  }

  /**
   * Start or continue the sequential connect flow.
   * @returns {Promise<{ done: boolean, redirectUrl?: string, mcpId?: string, label?: string, status: object }>}
   */
  async beginConnect() {
    for (const target of this.getTargets()) {
      const session = this.sessions.get(target.id);
      if (session?.connected) continue;

      try {
        await this.#connectTarget(target.id, { allowRedirect: true });
      } catch (err) {
        if (err instanceof UnauthorizedError || err?.name === 'UnauthorizedError') {
          const provider = this.pendingAuth.get(target.id)?.provider;
          const redirectUrl =
            provider?.takePendingRedirectUrl()?.toString() ||
            err.authorizationUrl?.toString?.() ||
            null;

          if (!redirectUrl) {
            session.error = 'OAuth required but no authorization URL was provided';
            throw new Error(session.error);
          }

          tokenStore.savePendingAuth({
            mcpId: target.id,
            kind: target.kind,
            label: target.label,
            startedAt: new Date().toISOString()
          });

          return {
            done: false,
            redirectUrl,
            mcpId: target.id,
            label: target.label,
            status: this.getStatus()
          };
        }

        session.error = err.message || String(err);
        throw err;
      }
    }

    tokenStore.clearPendingAuth();
    return { done: true, status: this.getStatus() };
  }

  /**
   * Complete OAuth for a pending MCP target, then continue the sequence.
   *
   * Never reuse a transport that already went through Client.connect()/start().
   * finishAuth may use the pending transport (for in-memory resource metadata),
   * then we always open a brand-new transport for the authenticated session.
   */
  async finishOAuth(mcpId, authorizationCode) {
    const target = MCP_TARGETS.find((t) => t.id === mcpId);
    if (!target) throw new Error(`Unknown MCP target: ${mcpId}`);

    const pending = this.pendingAuth.get(mcpId);
    const provider =
      pending?.provider ||
      new FileOAuthClientProvider({
        mcpId: target.id,
        redirectUrl: target.redirectUri
      });

    // Transport used only for the code→token exchange (may already be started).
    const exchangeTransport =
      pending?.transport ||
      new StreamableHTTPClientTransport(new URL(target.url), {
        authProvider: provider
      });

    console.log(`[oauth] Exchanging code for ${target.label} (${mcpId})`);
    try {
      await exchangeTransport.finishAuth(authorizationCode);
    } finally {
      this.pendingAuth.delete(mcpId);
      tokenStore.clearVerifier(mcpId);
      // Detach from session so #closeSession cannot revive this transport.
      const session = this.sessions.get(mcpId);
      if (session?.transport === exchangeTransport) {
        session.transport = null;
        session.provider = null;
        session.client = null;
        session.connected = false;
      }
      try {
        await exchangeTransport.close?.();
      } catch {
        // ignore — close() does not clear "started", so this instance is dead
      }
    }

    // Always a new transport after tokens are saved.
    await this.#connectTarget(mcpId, { allowRedirect: false });
    console.log(`[oauth] ${target.label} authorized and connected`);

    return this.beginConnect();
  }

  async disconnect() {
    for (const [id, session] of this.sessions) {
      await this.#closeSession(id);
      tokenStore.clearAll(id);
      session.connected = false;
      session.error = null;
    }
    this.pendingAuth.clear();
    tokenStore.clearPendingAuth();
    this.orgSource.clear();
    return this.getStatus();
  }

  async listOrganizations() {
    const loomi = this.getTargets().filter((t) => t.kind === 'loomi');
    const connected = loomi.filter((t) => this.sessions.get(t.id)?.connected);

    if (connected.length === 0) {
      const err = new Error('Connect to Loomi before listing organizations');
      err.status = 401;
      throw err;
    }

    const organizations = [];
    const errors = [];

    for (const target of connected) {
      try {
        const payload = await this.#callTool(target.id, 'list_cloud_organizations', {});
        const rows = this.#extractList(payload, ['data', 'organizations', 'cloud_organizations']);
        for (const row of rows) {
          const id = String(row.id ?? row.cloud_organization_id ?? '');
          if (!id) continue;
          this.orgSource.set(id, target.id);
          organizations.push({
            id,
            name: row.name || id,
            region: target.region,
            mcpId: target.id,
            admin_panel_url: row.admin_panel_url ?? null,
            enabled_modules: row.enabled_modules ?? []
          });
        }
      } catch (err) {
        errors.push({ mcpId: target.id, error: err.message || String(err) });
      }
    }

    // Dedupe by id, prefer first occurrence
    const seen = new Set();
    const deduped = [];
    for (const org of organizations) {
      if (seen.has(org.id)) continue;
      seen.add(org.id);
      deduped.push(org);
    }

    deduped.sort((a, b) => a.name.localeCompare(b.name));
    return { organizations: deduped, errors };
  }

  async listProjects(organizationId) {
    if (!organizationId) {
      const err = new Error('organization_id is required');
      err.status = 400;
      throw err;
    }

    let mcpId = this.orgSource.get(organizationId);
    if (!mcpId) {
      // Refresh org map, then retry
      await this.listOrganizations();
      mcpId = this.orgSource.get(organizationId);
    }

    if (!mcpId) {
      // Try each connected Loomi client
      const connected = this.getTargets().filter(
        (t) => t.kind === 'loomi' && this.sessions.get(t.id)?.connected
      );
      if (connected.length === 0) {
        const err = new Error('Connect to Loomi before listing projects');
        err.status = 401;
        throw err;
      }

      let lastError = null;
      for (const target of connected) {
        try {
          const projects = await this.#listProjectsOn(target.id, organizationId);
          this.orgSource.set(organizationId, target.id);
          return { projects, mcpId: target.id };
        } catch (err) {
          lastError = err;
        }
      }
      throw lastError || new Error('Unable to list projects for organization');
    }

    if (!this.sessions.get(mcpId)?.connected) {
      const err = new Error(`Loomi connection ${mcpId} is not connected`);
      err.status = 401;
      throw err;
    }

    const projects = await this.#listProjectsOn(mcpId, organizationId);
    return { projects, mcpId };
  }

  async #listProjectsOn(mcpId, organizationId) {
    const payload = await this.#callTool(mcpId, 'list_projects', {
      cloud_organization_id: organizationId
    });
    const rows = this.#extractList(payload, ['data', 'projects']);
    return rows
      .map((row) => ({
        id: String(row.id ?? row.project_id ?? ''),
        name: row.name || String(row.id ?? ''),
        category: row.category ?? null,
        url: row.url ?? null,
        workspace_id: row.workspace_id ?? null,
        workspace_name: row.workspace_name ?? null
      }))
      .filter((p) => p.id)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  #extractList(payload, keys) {
    if (Array.isArray(payload)) return payload;
    if (!payload || typeof payload !== 'object') return [];
    if (payload.success === false && payload.error) {
      throw new Error(payload.error);
    }
    for (const key of keys) {
      if (Array.isArray(payload[key])) return payload[key];
    }
    if (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) {
      for (const key of keys) {
        if (Array.isArray(payload.data[key])) return payload.data[key];
      }
    }
    return [];
  }

  async #callTool(mcpId, name, args) {
    const session = this.sessions.get(mcpId);
    if (!session?.connected || !session.client) {
      const err = new Error(`MCP ${mcpId} is not connected`);
      err.status = 401;
      throw err;
    }

    // Read-only guard: only allow listing tools used by this app
    const allowed = new Set(['list_cloud_organizations', 'list_projects']);
    if (!allowed.has(name)) {
      throw new Error(`Refusing to call non-read tool: ${name}`);
    }

    const result = await session.client.callTool({ name, arguments: args });
    if (result?.isError) {
      const message =
        (result.content || [])
          .filter((c) => c.type === 'text')
          .map((c) => c.text)
          .join('\n') || `Tool ${name} failed`;
      throw new Error(message);
    }
    return parseToolPayload(result);
  }

  async #connectTarget(mcpId, { allowRedirect }) {
    const target = MCP_TARGETS.find((t) => t.id === mcpId);
    if (!target) throw new Error(`Unknown MCP target: ${mcpId}`);

    const session = this.sessions.get(mcpId);
    session.error = null;

    if (session.connected && session.client) {
      return;
    }

    // Drop any previous session transport. Never reuse a started transport.
    await this.#closeSession(mcpId);

    const provider = new FileOAuthClientProvider({
      mcpId: target.id,
      redirectUrl: target.redirectUri,
      onRedirect: (url) => {
        console.log(`[oauth:${target.id}] Authorization required → ${url}`);
      }
    });
    const transport = new StreamableHTTPClientTransport(new URL(target.url), {
      authProvider: provider
    });

    const client = new Client(
      { name: 'digital-client-services', version: '0.1.0' },
      { capabilities: {} }
    );

    session.provider = provider;
    session.transport = transport;
    session.client = client;

    try {
      await client.connect(transport);
      session.connected = true;
      session.error = null;
      this.pendingAuth.delete(mcpId);
      console.log(`[mcp] Connected: ${target.label} (${target.url})`);
    } catch (err) {
      session.connected = false;
      session.client = null;

      if (
        allowRedirect &&
        (err instanceof UnauthorizedError || err?.name === 'UnauthorizedError')
      ) {
        // Keep transport only for finishAuth. Detach from session so a later
        // #closeSession cannot close it before the OAuth callback runs.
        session.transport = null;
        session.provider = null;
        this.pendingAuth.set(mcpId, { transport, provider });
        throw err;
      }

      try {
        await transport.close?.();
      } catch {
        // ignore
      }
      session.transport = null;
      session.provider = null;
      throw err;
    }
  }

  async #closeSession(mcpId) {
    const session = this.sessions.get(mcpId);
    if (!session) return;
    try {
      await session.transport?.close?.();
    } catch {
      // ignore
    }
    session.client = null;
    session.transport = null;
    session.provider = null;
    session.connected = false;
  }

  /**
   * Resolve which pending auth a callback belongs to.
   * Prefer OAuth state (mcpId), then in-memory pending, then disk, then kind.
   */
  resolvePendingForCallback(kind, stateMcpId) {
    if (stateMcpId) {
      const byState = MCP_TARGETS.find((t) => t.id === stateMcpId && t.kind === kind);
      if (byState) return byState.id;
    }

    const pendingIds = [...this.pendingAuth.keys()];
    const inMemory = pendingIds
      .map((id) => MCP_TARGETS.find((t) => t.id === id))
      .filter(Boolean)
      .filter((t) => t.kind === kind)
      .sort((a, b) => a.order - b.order)[0];
    if (inMemory) return inMemory.id;

    const saved = tokenStore.loadPendingAuth();
    if (saved?.mcpId) {
      const byDisk = MCP_TARGETS.find((t) => t.id === saved.mcpId && t.kind === kind);
      if (byDisk) return byDisk.id;
    }

    const next = MCP_TARGETS.find(
      (t) => t.kind === kind && !this.sessions.get(t.id)?.connected
    );
    return next?.id || null;
  }
}

export const mcpManager = new McpManager();
