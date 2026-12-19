import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it, vi } from 'vitest';
import { StaticTokenProvider } from '../../src/auth/static-token-provider.js';
import { ExpaAnalyticsClient } from '../../src/clients/expa-analytics-client.js';
import { ExpaGraphQLClient } from '../../src/clients/expa-graphql-client.js';
import { loadConfig } from '../../src/config.js';
import { createExpaMcpServer } from '../../src/server.js';

async function setupClientServer(env: Record<string, string | undefined>, failFetch = false) {
  const config = loadConfig({ EXPA_TOKEN: 'test-token', ...env });
  const tokenProvider = new StaticTokenProvider('test-token');
  const fetchFn = vi.fn(async () =>
    failFetch
      ? new Response(JSON.stringify({ errors: [{ message: 'Boom' }] }), { status: 500 })
      : new Response(JSON.stringify({ data: { ok: true } }), { status: 200 }),
  );
  const graphqlClient = new ExpaGraphQLClient({
    graphqlUrl: config.graphqlUrl,
    tokenProvider,
    fetchFn: fetchFn as unknown as typeof fetch,
  });
  const analyticsClient = new ExpaAnalyticsClient({
    analyticsUrl: config.analyticsUrl,
    tokenProvider,
    fetchFn: fetchFn as unknown as typeof fetch,
  });

  const server = createExpaMcpServer({ config, graphqlClient, analyticsClient });
  const client = new Client({ name: 'test-client', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

  return { client, server, fetchFn };
}

describe('MCP Server & Lean 5-Tool Surface', () => {
  it('registers the 4 read tools and hides expa_mutate when EXPA_READ_ONLY=true', async () => {
    const { client } = await setupClientServer({ EXPA_READ_ONLY: 'true' });
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual(['expa_analytics', 'expa_me', 'expa_query', 'expa_schema']);
  });

  it('registers all 5 tools when EXPA_READ_ONLY=false', async () => {
    const { client } = await setupClientServer({ EXPA_READ_ONLY: 'false' });
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual(['expa_analytics', 'expa_me', 'expa_mutate', 'expa_query', 'expa_schema']);
  });

  it('enforces mutation guard and rejects wrong operation types', async () => {
    const blocked = await setupClientServer({ EXPA_ALLOW_MUTATIONS: 'false' });
    const blockedRes = await blocked.client.callTool({
      name: 'expa_mutate',
      arguments: { mutation: 'mutation { updatePerson { id } }' },
    });
    expect(blockedRes.isError).toBe(true);

    const allowed = await setupClientServer({ EXPA_ALLOW_MUTATIONS: 'true' });
    const badQuery = await allowed.client.callTool({
      name: 'expa_query',
      arguments: { query: 'mutation { updatePerson { id } }' },
    });
    expect(badQuery.isError).toBe(true);

    const badMut = await allowed.client.callTool({
      name: 'expa_mutate',
      arguments: { mutation: 'query { currentPerson { id } }' },
    });
    expect(badMut.isError).toBe(true);

    const okMut = await allowed.client.callTool({
      name: 'expa_mutate',
      arguments: { mutation: 'mutation { updatePerson { id } }' },
    });
    expect(okMut.isError).toBeFalsy();
  });

  it('executes all read tools cleanly', async () => {
    const { client } = await setupClientServer({});
    const calls: Array<{ name: string; arguments: Record<string, unknown> }> = [
      { name: 'expa_me', arguments: {} },
      { name: 'expa_schema', arguments: {} },
      { name: 'expa_schema', arguments: { type_name: 'PeopleFilter' } },
      { name: 'expa_query', arguments: { query: 'query { currentPerson { id } }' } },
      {
        name: 'expa_analytics',
        arguments: { office_id: 1551, start_date: '2026-01-01', end_date: '2026-01-31' },
      },
    ];
    for (const call of calls) {
      const res = await client.callTool(call);
      expect(res.isError).toBeFalsy();
    }
  });

  it('returns error result when API fails', async () => {
    const { client } = await setupClientServer({}, true);
    const res = await client.callTool({ name: 'expa_me', arguments: {} });
    expect(res.isError).toBe(true);
  });
});
