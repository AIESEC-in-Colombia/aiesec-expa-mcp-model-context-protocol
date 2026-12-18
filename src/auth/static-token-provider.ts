import { normalizeToken, type TokenProvider } from './token-provider.js';

export class StaticTokenProvider implements TokenProvider {
  private readonly token: string;

  constructor(rawToken: string) {
    const normalized = normalizeToken(rawToken);
    if (!normalized) {
      throw new Error('StaticTokenProvider requires a non-empty EXPA token.');
    }
    this.token = normalized;
  }

  async getToken(): Promise<string> {
    return this.token;
  }

  invalidate(): void {
    // Static tokens cannot be invalidated or refreshed automatically.
  }

  getMode(): 'static' {
    return 'static';
  }

  canRefresh(): boolean {
    return false;
  }
}
