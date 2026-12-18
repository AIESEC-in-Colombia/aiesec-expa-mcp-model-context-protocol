import { describe, expect, it } from 'vitest';
import { StaticTokenProvider } from '../../src/auth/static-token-provider.js';
import { normalizeToken } from '../../src/auth/token-provider.js';

describe('StaticTokenProvider', () => {
  it('normalizes Bearer prefix and whitespace', async () => {
    const provider = new StaticTokenProvider('  Bearer my-secret-token  ');
    expect(await provider.getToken()).toBe('my-secret-token');
    expect(provider.getMode()).toBe('static');
    expect(provider.canRefresh()).toBe(false);
  });

  it('throws on empty token', () => {
    expect(() => new StaticTokenProvider('   ')).toThrow();
    expect(normalizeToken('Bearer   abc ')).toBe('abc');
  });
});
