import { tokenStore } from './token-store.js';

/**
 * File-backed OAuthClientProvider for MCP Streamable HTTP auth.
 * Implements the interface expected by @modelcontextprotocol/sdk.
 */
export class FileOAuthClientProvider {
  /**
   * @param {object} options
   * @param {string} options.mcpId
   * @param {string} options.redirectUrl
   * @param {(url: URL) => void} [options.onRedirect]
   */
  constructor({ mcpId, redirectUrl, onRedirect }) {
    this.mcpId = mcpId;
    this._redirectUrl = redirectUrl;
    this._onRedirect =
      onRedirect ||
      ((url) => {
        console.log(`[oauth:${mcpId}] Redirect to: ${url.toString()}`);
      });
    this._pendingRedirectUrl = null;
    this._clientMetadata = {
      client_name: 'Digital Client Services',
      redirect_uris: [redirectUrl],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none'
    };
  }

  get redirectUrl() {
    return this._redirectUrl;
  }

  get clientMetadata() {
    return this._clientMetadata;
  }

  /** Returned as OAuth `state` so callbacks can identify which MCP finished. */
  state() {
    return this.mcpId;
  }

  clientInformation() {
    return tokenStore.loadClientInformation(this.mcpId);
  }

  saveClientInformation(clientInformation) {
    tokenStore.saveClientInformation(this.mcpId, clientInformation);
  }

  tokens() {
    return tokenStore.loadTokens(this.mcpId);
  }

  saveTokens(tokens) {
    tokenStore.saveTokens(this.mcpId, tokens);
  }

  redirectToAuthorization(authorizationUrl) {
    this._pendingRedirectUrl = authorizationUrl;
    this._onRedirect(authorizationUrl);
  }

  takePendingRedirectUrl() {
    const url = this._pendingRedirectUrl;
    this._pendingRedirectUrl = null;
    return url;
  }

  saveCodeVerifier(codeVerifier) {
    tokenStore.saveVerifier(this.mcpId, codeVerifier);
  }

  codeVerifier() {
    const verifier = tokenStore.loadVerifier(this.mcpId);
    if (!verifier) {
      throw new Error(`No code verifier saved for ${this.mcpId}`);
    }
    return verifier;
  }

  saveDiscoveryState(state) {
    tokenStore.saveDiscovery(this.mcpId, state);
  }

  discoveryState() {
    return tokenStore.loadDiscovery(this.mcpId);
  }

  async invalidateCredentials(scope) {
    if (scope === 'all') {
      tokenStore.clearAll(this.mcpId);
      return;
    }
    if (scope === 'client') {
      tokenStore.clearClientInformation(this.mcpId);
      return;
    }
    if (scope === 'tokens') {
      tokenStore.clearTokens(this.mcpId);
      return;
    }
    if (scope === 'verifier') {
      tokenStore.clearVerifier(this.mcpId);
      return;
    }
    if (scope === 'discovery') {
      tokenStore.clearDiscovery(this.mcpId);
    }
  }
}
