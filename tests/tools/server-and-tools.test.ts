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

describe('MCP Server & Tools', () => {
  it('hides write tools when EXPA_READ_ONLY=true', async () => {
    const { client } = await setupClientServer({ EXPA_READ_ONLY: 'true' });
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name);
    expect(names).toContain('expa_get_current_person');
    expect(names).toContain('expa_graphql_query');
    expect(names).not.toContain('expa_update_person');
    expect(names).not.toContain('expa_graphql_mutation');
  });

  it('blocks write tools when EXPA_ALLOW_MUTATIONS=false and allows when true', async () => {
    const blocked = await setupClientServer({ EXPA_ALLOW_MUTATIONS: 'false' });
    const blockedRes = await blocked.client.callTool({
      name: 'expa_add_person_note',
      arguments: { person_id: '123', note: 'hello' },
    });
    expect(blockedRes.isError).toBe(true);

    const allowed = await setupClientServer({ EXPA_ALLOW_MUTATIONS: 'true' });
    const allowedRes = await allowed.client.callTool({
      name: 'expa_add_person_note',
      arguments: { person_id: '123', note: 'hello' },
    });
    expect(allowedRes.isError).toBeFalsy();
  });

  it('rejects mutations in expa_graphql_query and non-mutations in expa_graphql_mutation', async () => {
    const { client } = await setupClientServer({ EXPA_ALLOW_MUTATIONS: 'true' });
    const qRes = await client.callTool({
      name: 'expa_graphql_query',
      arguments: { query: 'mutation { updatePerson { id } }' },
    });
    expect(qRes.isError).toBe(true);

    const mRes = await client.callTool({
      name: 'expa_graphql_mutation',
      arguments: { mutation: 'query { currentPerson { id } }' },
    });
    expect(mRes.isError).toBe(true);

    const validM = await client.callTool({
      name: 'expa_graphql_mutation',
      arguments: { mutation: 'mutation { updatePerson { id } }' },
    });
    expect(validM.isError).toBeFalsy();
  });

  it('executes all read and write tools cleanly', async () => {
    const { client } = await setupClientServer({ EXPA_ALLOW_MUTATIONS: 'true' });

    const calls: Array<{ name: string; arguments: Record<string, unknown> }> = [
      { name: 'expa_get_current_person', arguments: {} },
      { name: 'expa_introspect_schema', arguments: {} },
      { name: 'expa_introspect_schema', arguments: { type_name: 'Person' } },
      {
        name: 'expa_search_people',
        arguments: { mcs: [1551], home_committee: [1858], registered_from: '2026-01-01T00:00:00Z', q: 'Ana' },
      },
      { name: 'expa_get_person', arguments: { id: '42' } },
      { name: 'expa_get_person_applications', arguments: { person_id: 42 } },
      {
        name: 'expa_search_applications',
        arguments: { person_home_lc: [1858], programmes: [7], statuses: ['applied'], date_from: '2026-01-01' },
      },
      { name: 'expa_get_application', arguments: { id: 99 } },
      {
        name: 'expa_search_opportunities',
        arguments: { programmes: [7], committees: [1858], statuses: ['open'], earliest_start_date: '2026-06-01' },
      },
      { name: 'expa_get_opportunity', arguments: { id: 55 } },
      { name: 'expa_list_committees', arguments: { q: 'Colombia', tag: 'MC' } },
      { name: 'expa_get_lc_alignments', arguments: { office_id: 1551 } },
      {
        name: 'expa_get_performance_analytics',
        arguments: { office_id: 1551, start_date: '2026-01-01', end_date: '2026-01-31' },
      },
      { name: 'expa_graphql_query', arguments: { query: 'query { currentPerson { id } }' } },
      { name: 'expa_update_person', arguments: { id: '42', person: { full_name: 'Test' } } },
      { name: 'expa_update_application_status', arguments: { id: '99', status: 'accepted', confirm: true } },
    ];

    for (const call of calls) {
      const res = await client.callTool(call);
      expect(res.isError).toBeFalsy();
    }
  });

  it('returns tool error results when API fails', async () => {
    const { client } = await setupClientServer({}, true);
    const res = await client.callTool({ name: 'expa_get_current_person', arguments: {} });
    expect(res.isError).toBe(true);
  });
});
