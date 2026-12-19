import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { InteractivePopupTokenProvider } from '../../src/auth/popup-token-provider.js';

describe('InteractivePopupTokenProvider', () => {
  it('opens loopback auth page, handles invalid attempts, validates submitted token, and caches it', async () => {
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
        expect((await fetch(authUrl)).status).toBe(200);
        expect((await fetch(`${parsed.origin}/nope`)).status).toBe(404);

        const callbackUrl = `${parsed.origin}/callback`;

        // Wrong CSRF state -> 403
        const badState = await fetch(callbackUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ state: 'wrong', token: 'x' }).toString(),
        });
        expect(badState.status).toBe(403);

        // Empty token -> 400
        const emptyTok = await fetch(callbackUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ state, token: '   ' }).toString(),
        });
        expect(emptyTok.status).toBe(400);

        // Invalid token -> 401
        const invalidTok = await fetch(callbackUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ state, token: 'bad-token' }).toString(),
        });
        expect(invalidTok.status).toBe(401);

        // Valid token -> 200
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

    expect(await provider.getToken()).toBe('valid-expa-cookie');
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
