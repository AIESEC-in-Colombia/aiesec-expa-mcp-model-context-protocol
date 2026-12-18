import fs from 'node:fs';
import path from 'node:path';
import { normalizeToken, type TokenProvider, type TokenRequestOptions } from './token-provider.js';

export interface LoginCredentials {
  email: string;
  password: string;
  cdpEndpoint?: string;
  chromiumExecutablePath?: string;
}

export type BrowserLoginExecutor = (creds: LoginCredentials) => Promise<string>;
export type TokenValidator = (token: string) => Promise<boolean>;

export interface LoginTokenProviderOptions {
  email: string;
  password: string;
  cdpEndpoint?: string;
  chromiumExecutablePath?: string;
  graphqlUrl: string;
  ttlMs?: number;
  validationGraceMs?: number;
  cachePath?: string;
  validateCachedToken?: boolean;
  loginExecutor?: BrowserLoginExecutor;
  tokenValidator?: TokenValidator;
  now?: () => number;
}

interface CachedTokenPayload {
  token: string;
  timestamp: number;
}

const DEFAULT_TTL_MS = 55 * 60 * 1000;
const DEFAULT_VALIDATION_GRACE_MS = 60 * 1000;

export async function defaultPlaywrightLoginExecutor(creds: LoginCredentials): Promise<string> {
  let playwright: typeof import('playwright-core');
  try {
    playwright = await import('playwright-core');
  } catch {
    throw new Error(
      'Automated EXPA login requires "playwright-core". Install it with `pnpm add playwright-core` (and `npx playwright install chromium` if not using EXPA_CDP_ENDPOINT), or provide EXPA_TOKEN directly.',
    );
  }

  const browser = creds.cdpEndpoint
    ? await playwright.chromium.connectOverCDP(creds.cdpEndpoint)
    : await playwright.chromium.launch({
        headless: true,
        ...(creds.chromiumExecutablePath ? { executablePath: creds.chromiumExecutablePath } : {}),
      });

  const ownContext = !creds.cdpEndpoint;
  const context = ownContext
    ? await browser.newContext()
    : (browser.contexts()[0] ?? (await browser.newContext()));
  const page = await context.newPage();

  try {
    await page.goto('https://auth.aiesec.org/members/sign_in', { waitUntil: 'networkidle' });
    await page.waitForSelector('input[name="user[email]"]');
    await page.fill('input[name="user[email]"]', creds.email);
    await page.click('input[type="submit"][value="Continue"]');
    await page.waitForLoadState('networkidle');

    // If redirected to OTP, fall back to password login
    const passwordLinkSelector = 'a[href="/members/password"]';
    try {
      await page.waitForSelector(passwordLinkSelector, { timeout: 10_000 });
      await page.click(passwordLinkSelector);
      await page.waitForLoadState('networkidle');
    } catch {
      // Already on password screen
    }

    await page.waitForSelector('input[name="user[password]"]', { timeout: 15_000 });
    await page.fill('input[name="user[password]"]', creds.password);

    const submitSelector = 'input#sign-in-button, input[type="submit"]';
    await page.waitForSelector(submitSelector, { timeout: 10_000 });
    await page.click(submitSelector);
    await page.waitForLoadState('networkidle');

    for (let attempt = 0; attempt < 30; attempt++) {
      const currentUrl = page.url();
      if (!currentUrl.includes('sign_in') && !currentUrl.includes('password') && !currentUrl.includes('otp')) {
        break;
      }
      await page.waitForTimeout(1000);
    }

    await page.goto('https://expa.aiesec.org', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);

    const cookies = await context.cookies();
    const tokenCookie = cookies.find((c) => c.name === 'expa-v4-aiesec_token');
    if (!tokenCookie?.value) {
      throw new Error('EXPA login completed but "expa-v4-aiesec_token" cookie was not found.');
    }

    return normalizeToken(tokenCookie.value);
  } finally {
    await page.close().catch(() => {});
    if (ownContext) {
      await context.close().catch(() => {});
    }
    await browser.close().catch(() => {});
  }
}

export function createDefaultTokenValidator(graphqlUrl: string): TokenValidator {
  return async (token: string): Promise<boolean> => {
    try {
      const res = await fetch(graphqlUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token,
        },
        body: JSON.stringify({
          query: 'query CurrentPersonCheck { currentPerson { id } }',
        }),
      });
      if (!res.ok) return false;
      const body = (await res.json()) as { data?: { currentPerson?: { id?: string | number } }; errors?: unknown[] };
      return Boolean(body.data?.currentPerson?.id) && !body.errors?.length;
    } catch {
      return false;
    }
  };
}

export class LoginTokenProvider implements TokenProvider {
  private readonly options: LoginTokenProviderOptions;
  private readonly ttlMs: number;
  private readonly validationGraceMs: number;
  private readonly loginExecutor: BrowserLoginExecutor;
  private readonly tokenValidator: TokenValidator;
  private readonly now: () => number;

  private cachedToken: string | null = null;
  private cachedAt = 0;
  private lastValidatedAt = 0;
  private inFlightLogin: Promise<string> | null = null;

  constructor(options: LoginTokenProviderOptions) {
    if (!options.email || !options.password) {
      throw new Error('LoginTokenProvider requires both EXPA_EMAIL and EXPA_PASSWORD.');
    }
    this.options = options;
    this.ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
    this.validationGraceMs = options.validationGraceMs ?? DEFAULT_VALIDATION_GRACE_MS;
    this.loginExecutor = options.loginExecutor ?? defaultPlaywrightLoginExecutor;
    this.tokenValidator = options.tokenValidator ?? createDefaultTokenValidator(options.graphqlUrl);
    this.now = options.now ?? (() => Date.now());
  }

  getMode(): 'login' {
    return 'login';
  }

  canRefresh(): boolean {
    return true;
  }

  invalidate(): void {
    this.cachedToken = null;
    this.cachedAt = 0;
    this.lastValidatedAt = 0;
    if (this.options.cachePath) {
      try {
        if (fs.existsSync(this.options.cachePath)) {
          fs.unlinkSync(this.options.cachePath);
        }
      } catch {
        // Ignore cache cleanup errors
      }
    }
  }

  async getToken(requestOptions: TokenRequestOptions = {}): Promise<string> {
    const forceRefresh = Boolean(requestOptions.forceRefresh);
    if (!forceRefresh) {
      const candidate = this.loadCandidateToken();
      if (candidate) {
        const withinGrace = this.now() - this.lastValidatedAt < this.validationGraceMs;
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

    return this.performSingleFlightLogin();
  }

  private loadCandidateToken(): string | null {
    const currentNow = this.now();
    if (this.cachedToken && currentNow - this.cachedAt < this.ttlMs) {
      return this.cachedToken;
    }

    if (this.options.cachePath && fs.existsSync(this.options.cachePath)) {
      try {
        const raw = fs.readFileSync(this.options.cachePath, 'utf8');
        const parsed = JSON.parse(raw) as CachedTokenPayload;
        if (parsed.token && typeof parsed.timestamp === 'number' && currentNow - parsed.timestamp < this.ttlMs) {
          this.cachedToken = normalizeToken(parsed.token);
          this.cachedAt = parsed.timestamp;
          return this.cachedToken;
        }
      } catch {
        // Ignore corrupt cache file
      }
    }

    return null;
  }

  private saveToken(token: string): void {
    const normalized = normalizeToken(token);
    const currentNow = this.now();
    this.cachedToken = normalized;
    this.cachedAt = currentNow;
    this.lastValidatedAt = currentNow;

    if (this.options.cachePath) {
      try {
        const dir = path.dirname(this.options.cachePath);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(
          this.options.cachePath,
          JSON.stringify({ token: normalized, timestamp: currentNow }),
          { mode: 0o600 },
        );
      } catch {
        // Ignore file cache write errors
      }
    }
  }

  private async performSingleFlightLogin(): Promise<string> {
    if (!this.inFlightLogin) {
      this.inFlightLogin = this.loginExecutor({
        email: this.options.email,
        password: this.options.password,
        cdpEndpoint: this.options.cdpEndpoint,
        chromiumExecutablePath: this.options.chromiumExecutablePath,
      })
        .then((token) => {
          const normalized = normalizeToken(token);
          if (!normalized) {
            throw new Error('EXPA login returned an empty token.');
          }
          this.saveToken(normalized);
          return normalized;
        })
        .finally(() => {
          this.inFlightLogin = null;
        });
    }
    return this.inFlightLogin;
  }
}
