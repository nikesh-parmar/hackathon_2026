import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './config.js';

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function safeId(id) {
  return String(id).replace(/[^a-zA-Z0-9_-]/g, '_');
}

function fileFor(mcpId, name) {
  return path.join(DATA_DIR, `${safeId(mcpId)}-${name}.json`);
}

function readJson(filePath) {
  try {
    if (!fs.existsSync(filePath)) return undefined;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return undefined;
  }
}

function writeJson(filePath, value) {
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2), 'utf8');
}

function removeFile(filePath) {
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    // ignore
  }
}

export const tokenStore = {
  loadTokens(mcpId) {
    return readJson(fileFor(mcpId, 'tokens'));
  },
  saveTokens(mcpId, tokens) {
    writeJson(fileFor(mcpId, 'tokens'), tokens);
  },
  clearTokens(mcpId) {
    removeFile(fileFor(mcpId, 'tokens'));
  },

  loadClientInformation(mcpId) {
    return readJson(fileFor(mcpId, 'client'));
  },
  saveClientInformation(mcpId, info) {
    writeJson(fileFor(mcpId, 'client'), info);
  },
  clearClientInformation(mcpId) {
    removeFile(fileFor(mcpId, 'client'));
  },

  loadVerifier(mcpId) {
    const data = readJson(fileFor(mcpId, 'verifier'));
    return data?.codeVerifier;
  },
  saveVerifier(mcpId, codeVerifier) {
    writeJson(fileFor(mcpId, 'verifier'), { codeVerifier });
  },
  clearVerifier(mcpId) {
    removeFile(fileFor(mcpId, 'verifier'));
  },

  loadDiscovery(mcpId) {
    return readJson(fileFor(mcpId, 'discovery'));
  },
  saveDiscovery(mcpId, state) {
    writeJson(fileFor(mcpId, 'discovery'), state);
  },
  clearDiscovery(mcpId) {
    removeFile(fileFor(mcpId, 'discovery'));
  },

  loadPendingAuth() {
    return readJson(path.join(DATA_DIR, 'pending-auth.json'));
  },
  savePendingAuth(payload) {
    writeJson(path.join(DATA_DIR, 'pending-auth.json'), payload);
  },
  clearPendingAuth() {
    removeFile(path.join(DATA_DIR, 'pending-auth.json'));
  },

  clearAll(mcpId) {
    this.clearTokens(mcpId);
    this.clearClientInformation(mcpId);
    this.clearVerifier(mcpId);
    this.clearDiscovery(mcpId);
  },

  clearEverything(mcpIds) {
    for (const id of mcpIds) this.clearAll(id);
    this.clearPendingAuth();
  }
};
