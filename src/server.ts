import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ExpaMcpConfig } from './config.js';
import type { ExpaAnalyticsClient } from './clients/expa-analytics-client.js';
import type { ExpaGraphQLClient } from './clients/expa-graphql-client.js';
import { registerAnalyticsTools } from './tools/analytics-tools.js';
import { registerApplicationTools } from './tools/application-tools.js';
import { registerAuthAndSchemaTools } from './tools/auth-schema-tools.js';
import { registerCommitteeTools } from './tools/committee-tools.js';
import { registerGraphqlTools } from './tools/graphql-tools.js';
import { registerOpportunityTools } from './tools/opportunity-tools.js';
import { registerPeopleTools } from './tools/people-tools.js';
import type { ToolContext } from './tools/tool-helpers.js';
import { registerWriteTools } from './tools/write-tools.js';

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

  const ctx: ToolContext = {
    config: deps.config,
    graphqlClient: deps.graphqlClient,
    analyticsClient: deps.analyticsClient,
    getTokenOverride: deps.getTokenOverride,
  };

  registerAuthAndSchemaTools(server, ctx);
  registerPeopleTools(server, ctx);
  registerApplicationTools(server, ctx);
  registerOpportunityTools(server, ctx);
  registerCommitteeTools(server, ctx);
  registerAnalyticsTools(server, ctx);
  registerGraphqlTools(server, ctx);

  if (!deps.config.readOnly) {
    registerWriteTools(server, ctx);
  }

  return server;
}
