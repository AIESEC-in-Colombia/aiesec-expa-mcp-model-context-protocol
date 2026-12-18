import { describe, expect, it, vi } from 'vitest';
import { generatePkcePair, OAuth2TokenProvider } from '../../src/auth/oauth2-token-provider.js';

describe('OAuth2TokenProvider', () => {
  it('generates valid S256 PKCE pairs', () => {
    const { verifier, challenge } = generatePkcePair();
    expect(verifier.length).toBeGreaterThan(20);
    expect(challenge.length).toBeGreaterThan(20);
    expect(challenge).not.toBe(verifier);
  });

  it('completes loopback authorization code exchange and refreshes via refresh_token', async () => {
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
      authorizeUrl: 'https://auth.aiesec.org/oauth/authorize',
      tokenUrl: 'https://auth.aiesec.org/oauth/token',
      redirectUri: 'http://127.0.0.1:18765/callback',
      fetchFn: fetchFn as unknown as typeof fetch,
      browserOpener: async (authUrl) => {
        const parsed = new URL(authUrl);
        const state = parsed.searchParams.get('state');
        const redirectUri = parsed.searchParams.get('redirect_uri');
        await fetch(`${redirectUri}?code=auth-code-xyz&state=${state}`);
      },
    });

    expect(provider.getMode()).toBe('oauth');
    expect(provider.canRefresh()).toBe(true);

    const t1 = await provider.getToken();
    expect(t1).toBe('oauth-access-1');

    // Cached hit
    expect(await provider.getToken()).toBe('oauth-access-1');
    expect(fetchFn).toHaveBeenCalledTimes(1);

    // Force refresh uses refresh_token
    const t2 = await provider.getToken({ forceRefresh: true });
    expect(t2).toBe('oauth-access-2');
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });
});
