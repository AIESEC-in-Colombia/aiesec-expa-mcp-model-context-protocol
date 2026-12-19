import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it } from 'vitest';
import { StaticTokenProvider } from '../../src/auth/static-token-provider.js';
import { ExpaAnalyticsClient } from '../../src/clients/expa-analytics-client.js';
import { ExpaGraphQLClient } from '../../src/clients/expa-graphql-client.js';
import { loadConfig } from '../../src/config.js';
import { createExpaMcpServer } from '../../src/server.js';

describe('MCP Documentation Resources', () => {
  it('exposes the 4 curated domain docs as lazy-loaded MCP resources', async () => {
    const config = loadConfig({ EXPA_TOKEN: 'test-token' });
    const tokenProvider = new StaticTokenProvider('test-token');
    const server = createExpaMcpServer({
      config,
      graphqlClient: new ExpaGraphQLClient({ graphqlUrl: config.graphqlUrl, tokenProvider }),
      analyticsClient: new ExpaAnalyticsClient({ analyticsUrl: config.analyticsUrl, tokenProvider }),
    });
    const client = new Client({ name: 'test-client', version: '1.0.0' });
    const [ct, st] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(st), client.connect(ct)]);

    const { resources } = await client.listResources();
    const uris = resources.map((r) => r.uri).sort();
    expect(uris).toEqual([
      'expa://docs/api-reference',
      'expa://docs/glossary',
      'expa://docs/im-knowledge-base',
      'expa://docs/resource-center',
    ]);

    const glossary = await client.readResource({ uri: 'expa://docs/glossary' });
    const first = glossary.contents[0];
    expect(first && 'text' in first ? first.text : '').toContain('EXPA Statuses');
  });
});
