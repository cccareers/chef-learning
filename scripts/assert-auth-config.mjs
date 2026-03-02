import fs from 'node:fs';
import path from 'node:path';

function loadEnvLocal(envPath) {
  if (!fs.existsSync(envPath)) {
    return {};
  }
  const out = {};
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const eq = line.indexOf('=');
    if (eq <= 0) {
      continue;
    }
    const key = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim();
    out[key] = value;
  }
  return out;
}

async function checkAuthorizeEndpoint({ hostname, clientId, redirectUri }) {
  const url = new URL(`https://${hostname}/user_management/authorize`);
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('screen_hint', 'sign-in');

  const response = await fetch(url, { redirect: 'manual' });
  const text = await response.text();
  let body = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  return { status: response.status, body, text };
}

async function main() {
  if (process.env.SKIP_AUTH_ASSERT === '1') {
    console.log('[auth-assert] SKIP_AUTH_ASSERT=1, skipping auth assertions');
    return;
  }

  const envPath = path.join(process.cwd(), '.env.local');
  const envFromFile = loadEnvLocal(envPath);
  const clientId = process.env.VITE_WORKOS_CLIENT_ID || envFromFile.VITE_WORKOS_CLIENT_ID;
  const apiHostname = process.env.VITE_WORKOS_API_HOSTNAME || envFromFile.VITE_WORKOS_API_HOSTNAME || 'apiauth.convex.dev';
  const redirectUri = process.env.VITE_WORKOS_REDIRECT_URI || envFromFile.VITE_WORKOS_REDIRECT_URI || 'http://127.0.0.1:5173';

  if (!clientId) {
    throw new Error('[auth-assert] Missing VITE_WORKOS_CLIENT_ID in .env.local');
  }

  const primary = await checkAuthorizeEndpoint({ hostname: apiHostname, clientId, redirectUri });
  const invalidClient =
    primary.status === 400 && primary.body?.error === 'invalid_client';

  if (!invalidClient) {
    console.log(`[auth-assert] OK: client_id works with ${apiHostname}`);
    return;
  }

  const workosDefault = await checkAuthorizeEndpoint({
    hostname: 'api.workos.com',
    clientId,
    redirectUri,
  });
  const likelyWorkosNativeClient = workosDefault.status >= 300 && workosDefault.status < 400;

  const hint = likelyWorkosNativeClient
    ? `The client_id looks valid on api.workos.com but invalid on ${apiHostname}.
This usually means you're using a WorkOS-native client with Convex Auth hostname.
Fix:
  1) Set VITE_WORKOS_CLIENT_ID in .env.local to the Convex-compatible client id
  2) Set WORKOS_CLIENT_ID in Convex env vars to the same value
  3) Restart pnpm run dev`
    : `The client_id is invalid for ${apiHostname}. Check VITE_WORKOS_CLIENT_ID and VITE_WORKOS_API_HOSTNAME.`;

  throw new Error(`[auth-assert] ${hint}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
