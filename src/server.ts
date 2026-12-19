import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ExpaMcpConfig } from './config.js';
import type { ExpaAnalyticsClient } from './clients/expa-analytics-client.js';
import type { ExpaGraphQLClient } from './clients/expa-graphql-client.js';
import { ExpaFacade } from './core/expa-facade.js';
import { registerExpaResources } from './tools/register-resources.js';
import { registerExpaTools } from './tools/register-tools.js';

export interface CreateExpaMcpServerDeps {
  config: ExpaMcpConfig;
  graphqlClient: ExpaGraphQLClient;
  analyticsClient: ExpaAnalyticsClient;
  getTokenOverride?: () => string | undefined;
}

export function createExpaMcpServer(deps: CreateExpaMcpServerDeps): McpServer {
  const server = new McpServer({
    name: 'aiesec-expa-mcp-model-context-protocol',
    version: '0.1.0',
  });

  const facade = new ExpaFacade({
    config: deps.config,
    graphqlClient: deps.graphqlClient,
    analyticsClient: deps.analyticsClient,
    getTokenOverride: deps.getTokenOverride,
  });

  registerExpaTools(server, facade);
  registerExpaResources(server);
  return server;
}
