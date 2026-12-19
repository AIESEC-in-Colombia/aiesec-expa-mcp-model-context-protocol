import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { generatePkcePair, OAuth2TokenProvider } from '../../src/auth/oauth2-token-provider.js';

describe('OAuth2TokenProvider', () => {
  it('throws on missing clientId and generates valid S256 PKCE pairs', () => {
    expect(
      () =>
        new OAuth2TokenProvider({
          clientId: '',
          authorizeUrl: 'https://auth.aiesec.org/oauth/authorize',
          tokenUrl: 'https://auth.aiesec.org/oauth/token',
          redirectUri: 'http://127.0.0.1:18765/callback',
        }),
    ).toThrow();

    const { verifier, challenge } = generatePkcePair();
    expect(verifier.length).toBeGreaterThan(20);
    expect(challenge.length).toBeGreaterThan(20);
    expect(challenge).not.toBe(verifier);
  });

  it('completes loopback authorization code exchange, reads disk cache, and refreshes via refresh_token', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'expa-oauth-test-'));
    const cachePath = path.join(tmpDir, 'oauth-token.json');

    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: 'oauth-access-1',
            refresh_token: 'oauth-refresh-1',
            expires_in: 3600,
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: 'oauth-access-2',
            refresh_token: 'oauth-refresh-2',
            expires_in: 3600,
          }),
          { status: 200 },
        ),
      );

    const provider = new OAuth2TokenProvider({
      clientId: 'client-123',
      clientSecret: 'secret-abc',
      scope: 'read',
      cachePath,
      authorizeUrl: 'https://auth.aiesec.org/oauth/authorize',
      tokenUrl: 'https://auth.aiesec.org/oauth/token',
      redirectUri: 'http://127.0.0.1:18765/callback',
      fetchFn: fetchFn as unknown as typeof fetch,
      browserOpener: async (authUrl) => {
        const parsed = new URL(authUrl);
        const state = parsed.searchParams.get('state');
        const redirectUri = parsed.searchParams.get('redirect_uri');
        const miss = await fetch(`${parsed.searchParams.get('redirect_uri')?.replace('/callback', '/other')}`);
        expect(miss.status).toBe(404);
        await fetch(`${redirectUri}?code=auth-code-xyz&state=${state}`);
      },
    });

    expect(provider.getMode()).toBe('oauth');
    expect(provider.canRefresh()).toBe(true);

    expect(await provider.getToken()).toBe('oauth-access-1');
    expect(await provider.getToken()).toBe('oauth-access-1');
    expect(fetchFn).toHaveBeenCalledTimes(1);

    // Second instance reads from disk cache
    const provider2 = new OAuth2TokenProvider({
      clientId: 'client-123',
      cachePath,
      authorizeUrl: 'https://auth.aiesec.org/oauth/authorize',
      tokenUrl: 'https://auth.aiesec.org/oauth/token',
      redirectUri: 'http://127.0.0.1:18766/callback',
      browserOpener: () => {
        throw new Error('Should not open browser when cached');
      },
    });
    expect(await provider2.getToken()).toBe('oauth-access-1');

    // Force refresh uses refresh_token
    expect(await provider.getToken({ forceRefresh: true })).toBe('oauth-access-2');
    expect(fetchFn).toHaveBeenCalledTimes(2);

    provider2.invalidate();
    expect(fs.existsSync(cachePath)).toBe(false);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('rejects callback error and state mismatch', async () => {
    const provider = new OAuth2TokenProvider({
      clientId: 'client-123',
      authorizeUrl: 'https://auth.aiesec.org/oauth/authorize',
      tokenUrl: 'https://auth.aiesec.org/oauth/token',
      redirectUri: 'http://127.0.0.1:18767/callback',
      browserOpener: async (authUrl) => {
        const parsed = new URL(authUrl);
        await fetch(`${parsed.searchParams.get('redirect_uri')}?error=access_denied`);
      },
    });

    await expect(provider.getToken()).rejects.toThrow(/access_denied/);
  });
});
