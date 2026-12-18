export type TokenProviderMode = 'static' | 'oauth' | 'popup' | 'remote';

export interface TokenRequestOptions {
  forceRefresh?: boolean;
}

export interface TokenProvider {
  getToken(options?: TokenRequestOptions): Promise<string>;
  invalidate(): void;
  getMode(): TokenProviderMode;
  canRefresh(): boolean;
}

/**
 * Normalizes an EXPA token by trimming whitespace and stripping any leading `Bearer ` prefix.
 */
export function normalizeToken(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.toLowerCase().startsWith('bearer ')) {
    return trimmed.slice(7).trim();
  }
  return trimmed;
}
