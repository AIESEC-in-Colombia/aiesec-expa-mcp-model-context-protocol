import { describe, expect, it, vi } from 'vitest';
import {
  ExpaApiError,
  ExpaGraphQLClient,
  isMutationOperation,
  isSubscriptionOperation,
} from '../../src/clients/expa-graphql-client.js';
import type { TokenProvider } from '../../src/auth/token-provider.js';

describe('ExpaGraphQLClient', () => {
  it('detects mutations and subscriptions accurately', () => {
    expect(isMutationOperation('mutation Update { updatePerson { id } }')).toBe(true);
    expect(isMutationOperation('# comment\n  mutation { x }')).toBe(true);
    expect(isMutationOperation('query { people { data { id } } }')).toBe(false);
    expect(isSubscriptionOperation('subscription { onApp { id } }')).toBe(true);
    expect(isSubscriptionOperation('query { x }')).toBe(false);
  });

  it('retries once with forceRefresh on 401 when provider is refreshable', async () => {
    const tokenProvider: TokenProvider = {
      getToken: vi.fn(async (opts) => (opts?.forceRefresh ? 'fresh-token' : 'stale-token')),
      invalidate: vi.fn(),
      getMode: () => 'login',
      canRefresh: () => true,
    };

    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ errors: [{ message: 'Unauthorized' }] }), { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { currentPerson: { id: '1' } } }), { status: 200 }));

    const client = new ExpaGraphQLClient({
      graphqlUrl: 'https://gis-api.aiesec.org/graphql',
      tokenProvider,
      fetchFn: fetchFn as unknown as typeof fetch,
    });

    const data = await client.execute<{ currentPerson: { id: string } }>('query { currentPerson { id } }');
    expect(data.currentPerson.id).toBe('1');
    expect(tokenProvider.invalidate).toHaveBeenCalledTimes(1);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('throws ExpaApiError on GraphQL errors', async () => {
    const tokenProvider: TokenProvider = {
      getToken: async () => 'tok',
      invalidate: () => {},
      getMode: () => 'static',
      canRefresh: () => false,
    };
    const fetchFn = vi.fn(async () => new Response(JSON.stringify({ errors: [{ message: 'Bad field' }] }), { status: 200 }));
    const client = new ExpaGraphQLClient({
      graphqlUrl: 'https://gis-api.aiesec.org/graphql',
      tokenProvider,
      fetchFn: fetchFn as unknown as typeof fetch,
    });

    await expect(client.execute('query { bad }')).rejects.toThrow(ExpaApiError);
  });
});
