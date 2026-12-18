import { describe, expect, it, vi } from 'vitest';
import { ExpaAnalyticsClient } from '../../src/clients/expa-analytics-client.js';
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
      analyticsUrl: 'https://analytics.api.aiesec.org/v2',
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
});
