import crypto from 'node:crypto';
import http from 'node:http';
import {
  clearTokenCache,
  defaultOpenSystemBrowser,
  readTokenCache,
  writeTokenCache,
  type BrowserOpener,
} from './token-cache.js';
import { normalizeToken, type TokenProvider, type TokenRequestOptions } from './token-provider.js';

export interface OAuth2TokenProviderOptions {
  clientId: string;
  clientSecret?: string;
  authorizeUrl: string;
  tokenUrl: string;
  redirectUri: string;
  scope?: string;
  ttlMs?: number;
  timeoutMs?: number;
  cachePath?: string;
  openBrowser?: boolean;
  browserOpener?: BrowserOpener;
  fetchFn?: typeof fetch;
  now?: () => number;
}

interface OAuthTokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

export function generatePkcePair(): { verifier: string; challenge: string } {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}

export class OAuth2TokenProvider implements TokenProvider {
  private readonly options: OAuth2TokenProviderOptions;
  private readonly ttlMs: number;
  private readonly timeoutMs: number;
  private readonly browserOpener: BrowserOpener;
  private readonly fetchFn: typeof fetch;
  private readonly now: () => number;

  private cachedToken: string | null = null;
  private refreshToken: string | undefined;
  private expiresAt = 0;
  private inFlightAuth: Promise<string> | null = null;

  constructor(options: OAuth2TokenProviderOptions) {
    if (!options.clientId) {
      throw new Error('OAuth2TokenProvider requires EXPA_OAUTH_CLIENT_ID.');
    }
    this.options = options;
    this.ttlMs = options.ttlMs ?? 55 * 60 * 1000;
    this.timeoutMs = options.timeoutMs ?? 5 * 60 * 1000;
    this.browserOpener = options.browserOpener ?? defaultOpenSystemBrowser;
    this.fetchFn = options.fetchFn ?? fetch;
    this.now = options.now ?? (() => Date.now());
  }

  getMode(): 'oauth' {
    return 'oauth';
  }

  canRefresh(): boolean {
    return true;
  }

  invalidate(): void {
    this.cachedToken = null;
    this.expiresAt = 0;
    clearTokenCache(this.options.cachePath);
  }

  async getToken(requestOptions: TokenRequestOptions = {}): Promise<string> {
    const forceRefresh = Boolean(requestOptions.forceRefresh);
    const currentNow = this.now();

    if (!forceRefresh) {
      if (this.cachedToken && currentNow < this.expiresAt) {
        return this.cachedToken;
      }
      const fromDisk = readTokenCache(this.options.cachePath, currentNow);
      if (fromDisk) {
        this.cachedToken = fromDisk.token;
        this.refreshToken = fromDisk.refreshToken;
        this.expiresAt = fromDisk.expiresAt;
        return fromDisk.token;
      }
    } else {
      this.cachedToken = null;
      this.expiresAt = 0;
    }

    if (!this.inFlightAuth) {
      this.inFlightAuth = this.authenticate().finally(() => {
        this.inFlightAuth = null;
      });
    }
    return this.inFlightAuth;
  }

  private async authenticate(): Promise<string> {
    if (this.refreshToken) {
      try {
        return await this.exchangeRefreshToken(this.refreshToken);
      } catch {
        this.refreshToken = undefined;
      }
    }
    return this.runInteractivePkceFlow();
  }

  private async exchangeRefreshToken(refreshToken: string): Promise<string> {
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: this.options.clientId,
    });
    if (this.options.clientSecret) {
      body.set('client_secret', this.options.clientSecret);
    }
    return this.postTokenRequest(body);
  }

  private async runInteractivePkceFlow(): Promise<string> {
    const redirect = new URL(this.options.redirectUri);
    const callbackPath = redirect.pathname || '/callback';
    const port = redirect.port ? Number.parseInt(redirect.port, 10) : 8765;
    const host = redirect.hostname || '127.0.0.1';

    const { verifier, challenge } = generatePkcePair();
    const state = crypto.randomBytes(16).toString('hex');

    const authUrl = new URL(this.options.authorizeUrl);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('client_id', this.options.clientId);
    authUrl.searchParams.set('redirect_uri', this.options.redirectUri);
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('code_challenge', challenge);
    authUrl.searchParams.set('code_challenge_method', 'S256');
    if (this.options.scope) {
      authUrl.searchParams.set('scope', this.options.scope);
    }

    const code = await this.listenForCallback(host, port, callbackPath, state, authUrl.toString());

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.options.redirectUri,
      client_id: this.options.clientId,
      code_verifier: verifier,
    });
    if (this.options.clientSecret) {
      body.set('client_secret', this.options.clientSecret);
    }

    return this.postTokenRequest(body);
  }

  private listenForCallback(
    host: string,
    port: number,
    callbackPath: string,
    expectedState: string,
    authUrl: string,
  ): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      let settled = false;
      const server = http.createServer((req, res) => {
        const reqUrl = new URL(req.url ?? '/', `http://${host}:${port}`);
        if (reqUrl.pathname !== callbackPath) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }

        const err = reqUrl.searchParams.get('error');
        const state = reqUrl.searchParams.get('state');
        const code = reqUrl.searchParams.get('code');

        if (err) {
          res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h1>Authentication failed</h1><p>You can close this tab.</p>');
          finish(new Error(`OAuth authorization error: ${err}`));
          return;
        }

        if (state !== expectedState || !code) {
          res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h1>Invalid OAuth state or missing code</h1>');
          finish(new Error('OAuth callback state mismatch or missing authorization code.'));
          return;
        }

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h1>AIESEC EXPA MCP Connected</h1><p>Authentication complete. You can close this tab.</p>');
        finish(null, code);
      });

      const timer = setTimeout(() => {
        finish(new Error('Timed out waiting for OAuth browser callback.'));
      }, this.timeoutMs);

      const finish = (err: Error | null, code?: string) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        server.close();
        if (err) reject(err);
        else resolve(code!);
      };

      server.on('error', (err) => finish(err));
      server.listen(port, host, () => {
        console.error(`[aiesec-expa-mcp] Open this URL to authenticate with AIESEC OAuth: ${authUrl}`);
        if (this.options.openBrowser !== false) {
          void this.browserOpener(authUrl);
        }
      });
    });
  }

  private async postTokenRequest(body: URLSearchParams): Promise<string> {
    const res = await this.fetchFn(this.options.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: body.toString(),
    });

    const data = (await res.json()) as OAuthTokenResponse;
    if (!res.ok || !data.access_token) {
      throw new Error(
        `OAuth token exchange failed: ${data.error_description || data.error || `HTTP ${res.status}`}`,
      );
    }

    const token = normalizeToken(data.access_token);
    const ttl = data.expires_in ? data.expires_in * 1000 : this.ttlMs;
    const expiresAt = this.now() + ttl;

    this.cachedToken = token;
    this.refreshToken = data.refresh_token ?? this.refreshToken;
    this.expiresAt = expiresAt;

    writeTokenCache(this.options.cachePath, {
      token,
      refreshToken: this.refreshToken,
      expiresAt,
    });

    return token;
  }
}
