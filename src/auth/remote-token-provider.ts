import { normalizeToken, type TokenProvider, type TokenRequestOptions } from './token-provider.js';

export interface RemoteTokenProviderOptions {
  endpoint: string;
  authHeader?: string;
  ttlMs?: number;
  fetchFn?: typeof fetch;
  now?: () => number;
}

interface RemoteTokenPayload {
  bearer_token?: string;
  access_token?: string;
  token?: string;
}

export class RemoteTokenProvider implements TokenProvider {
  private readonly options: RemoteTokenProviderOptions;
  private readonly ttlMs: number;
  private readonly fetchFn: typeof fetch;
  private readonly now: () => number;

  private cachedToken: string | null = null;
  private expiresAt = 0;
  private inFlight: Promise<string> | null = null;

  constructor(options: RemoteTokenProviderOptions) {
    if (!options.endpoint) {
      throw new Error('RemoteTokenProvider requires EXPA_TOKEN_ENDPOINT.');
    }
    this.options = options;
    this.ttlMs = options.ttlMs ?? 55 * 60 * 1000;
    this.fetchFn = options.fetchFn ?? fetch;
    this.now = options.now ?? (() => Date.now());
  }

  getMode(): 'remote' {
    return 'remote';
  }

  canRefresh(): boolean {
    return true;
  }

  invalidate(): void {
    this.cachedToken = null;
    this.expiresAt = 0;
  }

  async getToken(requestOptions: TokenRequestOptions = {}): Promise<string> {
    const forceRefresh = Boolean(requestOptions.forceRefresh);
    if (!forceRefresh && this.cachedToken && this.now() < this.expiresAt) {
      return this.cachedToken;
    }

    if (!this.inFlight) {
      this.inFlight = this.fetchRemoteToken(forceRefresh).finally(() => {
        this.inFlight = null;
      });
    }
    return this.inFlight;
  }

  private async fetchRemoteToken(forceRefresh: boolean): Promise<string> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    };
    if (this.options.authHeader) {
      headers.Authorization = this.options.authHeader;
    }

    const res = await this.fetchFn(this.options.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ force_refresh: forceRefresh }),
    });

    if (!res.ok) {
      throw new Error(`Remote token endpoint failed (HTTP ${res.status}).`);
    }

    const data = (await res.json()) as RemoteTokenPayload;
    const raw = data.bearer_token || data.access_token || data.token || '';
    const token = normalizeToken(raw);
    if (!token) {
      throw new Error('Remote token endpoint returned an empty token.');
    }

    this.cachedToken = token;
    this.expiresAt = this.now() + this.ttlMs;
    return token;
  }
}
