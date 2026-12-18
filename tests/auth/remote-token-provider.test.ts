import { describe, expect, it, vi } from 'vitest';
import { RemoteTokenProvider } from '../../src/auth/remote-token-provider.js';

describe('RemoteTokenProvider', () => {
  it('fetches, caches, and force-refreshes token from remote endpoint', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ bearer_token: 'Bearer remote-1' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'remote-2' }), { status: 200 }));

    const provider = new RemoteTokenProvider({
      endpoint: 'https://n8n.example.com/webhook/getAuthToken',
      authHeader: 'Bearer hook-secret',
      fetchFn: fetchFn as unknown as typeof fetch,
    });

    expect(provider.getMode()).toBe('remote');
    expect(provider.canRefresh()).toBe(true);

    expect(await provider.getToken()).toBe('remote-1');
    expect(await provider.getToken()).toBe('remote-1');
    expect(fetchFn).toHaveBeenCalledTimes(1);

    expect(await provider.getToken({ forceRefresh: true })).toBe('remote-2');
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });
});
