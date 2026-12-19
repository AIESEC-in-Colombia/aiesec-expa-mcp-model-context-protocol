import crypto from 'node:crypto';
import http from 'node:http';
import { captureTokenWithBrowserPopup, findSystemChromiumBrowser } from './browser-auto-capture.js';
import {
  clearTokenCache,
  createDefaultTokenValidator,
  defaultOpenSystemBrowser,
  readTokenCache,
  writeTokenCache,
  type BrowserOpener,
  type TokenValidator,
} from './token-cache.js';
import { normalizeToken, type TokenProvider, type TokenRequestOptions } from './token-provider.js';

export type AutoCaptureFn = (options: {
  timeoutMs?: number;
  onValidate?: (token: string) => Promise<boolean>;
}) => Promise<string>;

export interface InteractivePopupTokenProviderOptions {
  graphqlUrl: string;
  ttlMs?: number;
  validationGraceMs?: number;
  timeoutMs?: number;
  cachePath?: string;
  validateCachedToken?: boolean;
  openBrowser?: boolean;
  browserOpener?: BrowserOpener;
  autoCapture?: AutoCaptureFn;
  tokenValidator?: TokenValidator;
  now?: () => number;
}

const DEFAULT_TTL_MS = 55 * 60 * 1000;
const DEFAULT_VALIDATION_GRACE_MS = 60 * 1000;

function renderAuthPageHtml(state: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AIESEC EXPA — Connect MCP</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f5f7fa; color: #1a202c; margin: 0; padding: 2rem; }
    .card { max-width: 560px; margin: 2rem auto; background: #fff; border-radius: 12px; padding: 2rem; box-shadow: 0 4px 20px rgba(0,0,0,0.08); border-top: 4px solid #037EF3; }
    h1 { margin-top: 0; font-size: 1.35rem; color: #037EF3; }
    ol { padding-left: 1.25rem; line-height: 1.6; }
    .btn { display: inline-block; background: #037EF3; color: #fff; text-decoration: none; padding: 0.65rem 1.1rem; border-radius: 8px; font-weight: 600; border: none; cursor: pointer; font-size: 0.95rem; }
    .btn:hover { background: #0268cc; }
    textarea { width: 100%; box-sizing: border-box; min-height: 84px; padding: 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-family: monospace; margin: 0.75rem 0; }
    .hint { font-size: 0.85rem; color: #4a5568; }
    code { background: #edf2f7; padding: 0.15rem 0.35rem; border-radius: 4px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Connect AIESEC EXPA to Model Context Protocol</h1>
    <ol>
      <li>Sign in to EXPA in a new tab using your normal AIESEC account (Google / Email / OTP):<br/><br/>
        <a class="btn" href="https://expa.aiesec.org" target="_blank" rel="noopener noreferrer">Open expa.aiesec.org</a>
      </li>
      <li>Copy your <code>expa-v4-aiesec_token</code> cookie value from DevTools (Application &rarr; Cookies &rarr; <code>https://expa.aiesec.org</code>).</li>
      <li>Paste it below to connect your local MCP session:</li>
    </ol>
    <form method="POST" action="/callback">
      <input type="hidden" name="state" value="${state}" />
      <textarea name="token" placeholder="Paste expa-v4-aiesec_token here..." required></textarea>
      <button class="btn" type="submit">Connect EXPA Session</button>
    </form>
    <p class="hint">Your token is validated against <code>gis-api.aiesec.org</code> and cached locally with <code>0600</code> permissions. No password is ever stored.</p>
  </div>
</body>
</html>`;
}

export class InteractivePopupTokenProvider implements TokenProvider {
  private readonly options: InteractivePopupTokenProviderOptions;
  private readonly ttlMs: number;
  private readonly validationGraceMs: number;
  private readonly timeoutMs: number;
  private readonly browserOpener: BrowserOpener;
  private readonly tokenValidator: TokenValidator;
  private readonly now: () => number;

  private cachedToken: string | null = null;
  private expiresAt = 0;
  private lastValidatedAt = 0;
  private inFlightAuth: Promise<string> | null = null;

  constructor(options: InteractivePopupTokenProviderOptions) {
    this.options = options;
    this.ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
    this.validationGraceMs = options.validationGraceMs ?? DEFAULT_VALIDATION_GRACE_MS;
    this.timeoutMs = options.timeoutMs ?? 5 * 60 * 1000;
    this.browserOpener = options.browserOpener ?? defaultOpenSystemBrowser;
    this.tokenValidator = options.tokenValidator ?? createDefaultTokenValidator(options.graphqlUrl);
    this.now = options.now ?? (() => Date.now());
  }

  getMode(): 'popup' {
    return 'popup';
  }

  canRefresh(): boolean {
    return true;
  }

  invalidate(): void {
    this.cachedToken = null;
    this.expiresAt = 0;
    this.lastValidatedAt = 0;
    clearTokenCache(this.options.cachePath);
  }

  async getToken(requestOptions: TokenRequestOptions = {}): Promise<string> {
    const forceRefresh = Boolean(requestOptions.forceRefresh);
    const currentNow = this.now();

    if (!forceRefresh) {
      const candidate = this.loadCandidate(currentNow);
      if (candidate) {
        const withinGrace = currentNow - this.lastValidatedAt < this.validationGraceMs;
        if (this.options.validateCachedToken === false || withinGrace) {
          return candidate;
        }
        const valid = await this.tokenValidator(candidate);
        if (valid) {
          this.lastValidatedAt = this.now();
          return candidate;
        }
        this.invalidate();
      }
    } else {
      this.invalidate();
    }

    if (!this.inFlightAuth) {
      this.inFlightAuth = this.runPopupFlow().finally(() => {
        this.inFlightAuth = null;
      });
    }
    return this.inFlightAuth;
  }

  private loadCandidate(currentNow: number): string | null {
    if (this.cachedToken && currentNow < this.expiresAt) {
      return this.cachedToken;
    }
    const fromDisk = readTokenCache(this.options.cachePath, currentNow);
    if (fromDisk) {
      this.cachedToken = fromDisk.token;
      this.expiresAt = fromDisk.expiresAt;
      return fromDisk.token;
    }
    return null;
  }

  private async runPopupFlow(): Promise<string> {
    // Prefer zero-copy-paste auto-capture popup via system Chrome/Edge when available
    if (this.options.autoCapture || (!this.options.browserOpener && findSystemChromiumBrowser())) {
      const captureFn = this.options.autoCapture ?? captureTokenWithBrowserPopup;
      const token = await captureFn({
        timeoutMs: this.timeoutMs,
        onValidate: this.tokenValidator,
      });
      const currentNow = this.now();
      const expiresAt = currentNow + this.ttlMs;
      this.cachedToken = token;
      this.expiresAt = expiresAt;
      this.lastValidatedAt = currentNow;
      writeTokenCache(this.options.cachePath, { token, expiresAt });
      return token;
    }

    const state = crypto.randomBytes(16).toString('hex');

    return new Promise<string>((resolve, reject) => {
      let settled = false;
      const server = http.createServer(async (req, res) => {
        const addr = server.address();
        const port = typeof addr === 'object' && addr ? addr.port : 0;
        const reqUrl = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);

        if (req.method === 'GET' && reqUrl.pathname === '/auth') {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(renderAuthPageHtml(state));
          return;
        }

        if (req.method === 'POST' && reqUrl.pathname === '/callback') {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const rawBody = Buffer.concat(chunks).toString('utf8');
          const params = new URLSearchParams(rawBody);
          const submittedState = params.get('state');
          const rawToken = params.get('token') ?? '';

          if (submittedState !== state) {
            res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end('<h1>Invalid CSRF state</h1>');
            return;
          }

          const token = normalizeToken(rawToken);
          if (!token) {
            res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end('<h1>Empty token</h1><p>Please go back and paste a valid token.</p>');
            return;
          }

          const valid = await this.tokenValidator(token);
          if (!valid) {
            res.writeHead(401, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end('<h1>Token rejected by EXPA</h1><p>Please check your token and try again.</p>');
            return;
          }

          const currentNow = this.now();
          const expiresAt = currentNow + this.ttlMs;
          this.cachedToken = token;
          this.expiresAt = expiresAt;
          this.lastValidatedAt = currentNow;
          writeTokenCache(this.options.cachePath, { token, expiresAt });

          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h1>Connected to AIESEC EXPA</h1><p>You can close this tab and return to your AI client.</p>');
          finish(null, token);
          return;
        }

        res.writeHead(404);
        res.end('Not found');
      });

      const timer = setTimeout(() => {
        finish(new Error('Timed out waiting for interactive EXPA browser authentication.'));
      }, this.timeoutMs);

      const finish = (err: Error | null, token?: string) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        server.close();
        if (err) reject(err);
        else resolve(token!);
      };

      server.on('error', (err) => finish(err));
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        const port = typeof addr === 'object' && addr ? addr.port : 0;
        const authUrl = `http://127.0.0.1:${port}/auth?state=${state}`;
        console.error(`[aiesec-expa-mcp] Open this URL to connect your EXPA session: ${authUrl}`);
        if (this.options.openBrowser !== false) {
          void this.browserOpener(authUrl);
        }
      });
    });
  }
}
