import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { InteractivePopupTokenProvider } from '../../src/auth/popup-token-provider.js';

describe('InteractivePopupTokenProvider', () => {
  it('opens loopback auth page, validates submitted token, and caches it', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'expa-popup-test-'));
    const cachePath = path.join(tmpDir, 'token.json');
    const tokenValidator = vi.fn(async (tok: string) => tok === 'valid-expa-cookie');

    const provider = new InteractivePopupTokenProvider({
      graphqlUrl: 'https://gis-api.aiesec.org/graphql',
      cachePath,
      tokenValidator,
      browserOpener: async (authUrl) => {
        const parsed = new URL(authUrl);
        const state = parsed.searchParams.get('state') ?? '';
        const getRes = await fetch(authUrl);
        expect(getRes.status).toBe(200);

        const callbackUrl = `${parsed.origin}/callback`;
        const postRes = await fetch(callbackUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ state, token: 'Bearer valid-expa-cookie' }).toString(),
        });
        expect(postRes.status).toBe(200);
      },
    });

    expect(provider.getMode()).toBe('popup');
    expect(provider.canRefresh()).toBe(true);

    const token = await provider.getToken();
    expect(token).toBe('valid-expa-cookie');
    expect(fs.existsSync(cachePath)).toBe(true);

    // Second provider instance loads from cache without opening browser
    const provider2 = new InteractivePopupTokenProvider({
      graphqlUrl: 'https://gis-api.aiesec.org/graphql',
      cachePath,
      validateCachedToken: false,
      browserOpener: () => {
        throw new Error('Should not open browser when cached');
      },
    });
    expect(await provider2.getToken()).toBe('valid-expa-cookie');

    provider2.invalidate();
    expect(fs.existsSync(cachePath)).toBe(false);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
