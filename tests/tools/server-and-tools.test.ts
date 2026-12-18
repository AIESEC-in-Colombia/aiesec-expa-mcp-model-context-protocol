import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it, vi } from 'vitest';
import { StaticTokenProvider } from '../../src/auth/static-token-provider.js';
import { ExpaAnalyticsClient } from '../../src/clients/expa-analytics-client.js';
import { ExpaGraphQLClient } from '../../src/clients/expa-graphql-client.js';
import { loadConfig } from '../../src/config.js';
import { createExpaMcpServer } from '../../src/server.js';

async function setupClientServer(env: Record<string, string | undefined>) {
  const config = loadConfig({ EXPA_TOKEN: 'test-token', ...env });
  const tokenProvider = new StaticTokenProvider('test-token');
  const fetchFn = vi.fn(async () => new Response(JSON.stringify({ data: { ok: true } }), { status: 200 }));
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

  it('rejects mutations in expa_graphql_query', async () => {
    const { client } = await setupClientServer({});
    const res = await client.callTool({
      name: 'expa_graphql_query',
      arguments: { query: 'mutation { updatePerson { id } }' },
    });
    expect(res.isError).toBe(true);
  });
});
