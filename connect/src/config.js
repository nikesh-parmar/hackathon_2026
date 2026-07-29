import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, '.data');
export const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

export const IS_RENDER = Boolean(process.env.RENDER);
export const PORT = Number(process.env.PORT || 3847);

// Always bind all interfaces. Render scans 0.0.0.0 — never bind localhost there.
// HOST from env is ignored for listening (common misconfig: HOST=localhost on Render).
export const BIND_HOST = '0.0.0.0';
export const HOST = BIND_HOST;

function resolveBaseUrl() {
  const configured = (process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || '')
    .trim()
    .replace(/\/$/, '');
  if (configured) return configured;
  return `http://localhost:${PORT}`;
}

export const BASE_URL = resolveBaseUrl();

if (IS_RENDER && /localhost|127\.0\.0\.1/.test(BASE_URL)) {
  console.warn(
    `[config] BASE_URL is ${BASE_URL} on Render — set BASE_URL to your https://….onrender.com URL so OAuth callbacks work.`
  );
}

export const LOOMI_CALLBACK_PATH = '/oauth/callback';
export const GLEAN_CALLBACK_PATH = '/oauth/glean/callback';

function parseCsvUrls(value, fallback) {
  const raw = (value ?? fallback).trim();
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function regionFromLoomiUrl(url) {
  try {
    const host = new URL(url).hostname;
    const match = host.match(/^([a-z0-9-]+)\.connect\.loomi\.ai$/i);
    return match ? match[1].toUpperCase() : host;
  } catch {
    return 'LOOMI';
  }
}

const loomiUrls = parseCsvUrls(
  process.env.LOOMI_MCP_URLS,
  'https://eu.connect.loomi.ai/mcp,https://uk.connect.loomi.ai/mcp'
);

const gleanUrl =
  process.env.GLEAN_MCP_URL || 'https://bloomreach-be.glean.com/mcp/default';

export const MCP_TARGETS = [
  ...loomiUrls.map((url, index) => {
    const region = regionFromLoomiUrl(url);
    return {
      id: `loomi-${region.toLowerCase()}`,
      kind: 'loomi',
      label: `Loomi ${region}`,
      region,
      url,
      callbackPath: LOOMI_CALLBACK_PATH,
      redirectUri: `${BASE_URL}${LOOMI_CALLBACK_PATH}`,
      order: index
    };
  }),
  {
    id: 'glean',
    kind: 'glean',
    label: 'Glean',
    region: null,
    url: gleanUrl,
    callbackPath: GLEAN_CALLBACK_PATH,
    redirectUri: `${BASE_URL}${GLEAN_CALLBACK_PATH}`,
    order: loomiUrls.length
  }
];

// Never auto-open a browser on Render / PaaS.
export const OPEN_BROWSER =
  process.env.OPEN_BROWSER === 'true' ||
  (process.env.OPEN_BROWSER !== 'false' && !IS_RENDER);
