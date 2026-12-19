import { describe, expect, it, vi } from 'vitest';
import { ExpaAnalyticsClient } from '../../src/clients/expa-analytics-client.js';
import { ExpaApiError } from '../../src/clients/expa-graphql-client.js';
import type { TokenProvider } from '../../src/auth/token-provider.js';

describe('ExpaAnalyticsClient', () => {
  it('calls analytics endpoint with expected query params', async () => {
    const tokenProvider: TokenProvider = {
      getToken: async () => 'tok-123',
      invalidate: () => {},
      getMode: () => 'static',
      canRefresh: () => false,
    };

    const fetchFn = vi.fn(async () => new Response(JSON.stringify({ o_applied_7: { doc_count: 10 } }), { status: 200 }));
    const client = new ExpaAnalyticsClient({
      analyticsUrl: 'https://analytics.api.aiesec.org/v2/',
      tokenProvider,
      fetchFn: fetchFn as unknown as typeof fetch,
    });

    const res = await client.getPerformanceAnalytics<{ o_applied_7: { doc_count: number } }>({
      officeId: 1551,
      startDate: '2026-01-01',
      endDate: '2026-01-31',
    });

    expect(res.o_applied_7.doc_count).toBe(10);
    const calledUrl = new URL(fetchFn.mock.calls[0]?.[0] as string);
    expect(calledUrl.searchParams.get('access_token')).toBe('tok-123');
    expect(calledUrl.searchParams.get('performance_v3[office_id]')).toBe('1551');
  });

  it('retries once on 401 when refreshable and throws on HTTP/non-JSON errors', async () => {
    const tokenProvider: TokenProvider = {
      getToken: vi.fn(async (opts) => (opts?.forceRefresh ? 'fresh-tok' : 'stale-tok')),
      invalidate: vi.fn(),
      getMode: () => 'popup',
      canRefresh: () => true,
    };

    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(new Response('Unauthorized', { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }))
      .mockResolvedValueOnce(new Response('not-json', { status: 200 }))
      .mockResolvedValueOnce(new Response('Server Error', { status: 500 }));

    const client = new ExpaAnalyticsClient({
      analyticsUrl: 'https://analytics.api.aiesec.org/v2',
      tokenProvider,
      fetchFn: fetchFn as unknown as typeof fetch,
    });

    const ok = await client.getPerformanceAnalytics<{ ok: boolean }>({
      officeId: 1551,
      startDate: '2026-01-01',
      endDate: '2026-01-31',
    });
    expect(ok.ok).toBe(true);
    expect(tokenProvider.invalidate).toHaveBeenCalledTimes(1);

    await expect(
      client.getPerformanceAnalytics(
        { officeId: 1551, startDate: '2026-01-01', endDate: '2026-01-31' },
        { tokenOverride: 'Bearer custom' },
      ),
    ).rejects.toThrow(ExpaApiError);

    await expect(
      client.getPerformanceAnalytics({ officeId: 1551, startDate: '2026-01-01', endDate: '2026-01-31' }),
    ).rejects.toThrow(ExpaApiError);
  });
});
