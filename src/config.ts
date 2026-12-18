export type AuthMode = 'auto' | 'token' | 'login';
export type TransportMode = 'stdio' | 'http';

export interface ExpaMcpConfig {
  authMode: AuthMode;
  token?: string;
  email?: string;
  password?: string;
  cdpEndpoint?: string;
  chromiumExecutablePath?: string;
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
  if (normalized === 'token' || normalized === 'login' || normalized === 'auto') {
    return normalized;
  }
  return 'auto';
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
  const config: ExpaMcpConfig = {
    authMode: parseAuthMode(env.EXPA_AUTH_MODE),
    token: env.EXPA_TOKEN?.trim() || env.EXPA_ACCESS_TOKEN?.trim() || undefined,
    email: env.EXPA_EMAIL?.trim() || undefined,
    password: env.EXPA_PASSWORD || undefined,
    cdpEndpoint: env.EXPA_CDP_ENDPOINT?.trim() || undefined,
    chromiumExecutablePath: env.EXPA_CHROMIUM_EXECUTABLE_PATH?.trim() || undefined,
    tokenTtlMs: parsePositiveInt(env.EXPA_TOKEN_TTL_MS, 55 * 60 * 1000),
    tokenCachePath: env.EXPA_TOKEN_CACHE_PATH?.trim() || undefined,
    validateCachedToken: parseBoolean(env.EXPA_VALIDATE_CACHED_TOKEN, true),
    graphqlUrl: env.EXPA_GRAPHQL_URL?.trim() || 'https://gis-api.aiesec.org/graphql',
    analyticsUrl: (env.EXPA_ANALYTICS_URL?.trim() || 'https://analytics.api.aiesec.org/v2').replace(/\/+$/, ''),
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
      config.httpPort = parsePositiveInt(next, config.httpPort);
      i++;
    } else if (arg === '--read-only') {
      config.readOnly = true;
    } else if (arg === '--allow-mutations') {
      config.allowMutations = true;
    }
  }

  return config;
}
