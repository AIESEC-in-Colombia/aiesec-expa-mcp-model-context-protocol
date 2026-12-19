import os from 'node:os';
import path from 'node:path';

export type AuthMode = 'auto' | 'token' | 'oauth' | 'popup' | 'remote';
export type TransportMode = 'stdio' | 'http';

export interface ExpaMcpConfig {
  authMode: AuthMode;
  token?: string;
  oauthClientId?: string;
  oauthClientSecret?: string;
  oauthAuthorizeUrl: string;
  oauthTokenUrl: string;
  oauthRedirectUri: string;
  oauthScope?: string;
  tokenEndpoint?: string;
  tokenEndpointAuth?: string;
  popupTimeoutMs: number;
  openBrowser: boolean;
  tokenTtlMs: number;
  tokenCachePath?: string;
  validateCachedToken: boolean;
  graphqlUrl: string;
  analyticsUrl: string;
  readOnly: boolean;
  allowMutations: boolean;
  transport: TransportMode;
  httpHost: string;
  httpPort: number;
  httpAuthToken?: string;
}

function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value.trim() === '') return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return defaultValue;
}

function parsePositiveInt(value: string | undefined, defaultValue: number): number {
  if (!value) return defaultValue;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : defaultValue;
}

function parsePort(value: string | undefined, defaultValue: number): number {
  if (value === undefined || value.trim() === '') return defaultValue;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : defaultValue;
}

function parseAuthMode(value: string | undefined): AuthMode {
  const normalized = value?.trim().toLowerCase();
  if (
    normalized === 'token' ||
    normalized === 'oauth' ||
    normalized === 'popup' ||
    normalized === 'remote' ||
    normalized === 'auto'
  ) {
    return normalized;
  }
  return 'auto';
}

export function stripTrailingSlashes(value: string): string {
  let result = value;
  while (result.endsWith('/')) {
    result = result.slice(0, -1);
  }
  return result;
}

function parseTransport(value: string | undefined): TransportMode {
  const normalized = value?.trim().toLowerCase();
  if (normalized === 'http') return 'http';
  return 'stdio';
}

export function loadConfig(
  env: Record<string, string | undefined> = process.env,
  argv: string[] = [],
): ExpaMcpConfig {
  const defaultCachePath = path.join(os.homedir(), '.aiesec-expa-mcp', 'token.json');

  const config: ExpaMcpConfig = {
    authMode: parseAuthMode(env.EXPA_AUTH_MODE),
    token: env.EXPA_TOKEN?.trim() || env.EXPA_ACCESS_TOKEN?.trim() || undefined,
    oauthClientId: env.EXPA_OAUTH_CLIENT_ID?.trim() || undefined,
    oauthClientSecret: env.EXPA_OAUTH_CLIENT_SECRET?.trim() || undefined,
    oauthAuthorizeUrl: env.EXPA_OAUTH_AUTHORIZE_URL?.trim() || 'https://auth.aiesec.org/oauth/authorize',
    oauthTokenUrl: env.EXPA_OAUTH_TOKEN_URL?.trim() || 'https://auth.aiesec.org/oauth/token',
    oauthRedirectUri: env.EXPA_OAUTH_REDIRECT_URI?.trim() || 'http://127.0.0.1:8765/callback',
    oauthScope: env.EXPA_OAUTH_SCOPE?.trim() || undefined,
    tokenEndpoint: env.EXPA_TOKEN_ENDPOINT?.trim() || undefined,
    tokenEndpointAuth: env.EXPA_TOKEN_ENDPOINT_AUTH?.trim() || undefined,
    popupTimeoutMs: parsePositiveInt(env.EXPA_POPUP_TIMEOUT_MS, 5 * 60 * 1000),
    openBrowser: parseBoolean(env.EXPA_OPEN_BROWSER, true),
    tokenTtlMs: parsePositiveInt(env.EXPA_TOKEN_TTL_MS, 55 * 60 * 1000),
    tokenCachePath: env.EXPA_TOKEN_CACHE_PATH !== undefined
      ? env.EXPA_TOKEN_CACHE_PATH.trim() || undefined
      : defaultCachePath,
    validateCachedToken: parseBoolean(env.EXPA_VALIDATE_CACHED_TOKEN, true),
    graphqlUrl: env.EXPA_GRAPHQL_URL?.trim() || 'https://gis-api.aiesec.org/graphql',
    analyticsUrl: stripTrailingSlashes(env.EXPA_ANALYTICS_URL?.trim() || 'https://analytics.api.aiesec.org/v2'),
    readOnly: parseBoolean(env.EXPA_READ_ONLY, false),
    allowMutations: parseBoolean(env.EXPA_ALLOW_MUTATIONS, false),
    transport: parseTransport(env.EXPA_TRANSPORT),
    httpHost: env.MCP_HTTP_HOST?.trim() || '127.0.0.1',
    httpPort: parsePort(env.MCP_HTTP_PORT || env.PORT, 3000),
    httpAuthToken: env.MCP_HTTP_AUTH_TOKEN?.trim() || undefined,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--transport' && next) {
      config.transport = parseTransport(next);
      i++;
    } else if (arg === '--host' && next) {
      config.httpHost = next;
      i++;
    } else if (arg === '--port' && next) {
      config.httpPort = parsePort(next, config.httpPort);
      i++;
    } else if (arg === '--read-only') {
      config.readOnly = true;
    } else if (arg === '--allow-mutations') {
      config.allowMutations = true;
    }
  }

  return config;
}
