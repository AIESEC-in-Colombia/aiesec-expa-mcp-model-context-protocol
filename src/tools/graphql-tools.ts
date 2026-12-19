import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { isMutationOperation, isSubscriptionOperation } from '../clients/expa-graphql-client.js';
import { errorResult, jsonResult, type ToolContext } from './tool-helpers.js';

export function registerGraphqlTools(server: McpServer, ctx: ToolContext): void {
  server.tool(
    'expa_graphql_query',
    'Execute a read-only GraphQL query against gis-api.aiesec.org/graphql. Rejects mutations and subscriptions.',
    {
      query: z.string().min(1).describe('GraphQL query document.'),
      variables: z.record(z.string(), z.unknown()).optional().describe('Optional GraphQL variables object.'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async ({ query, variables }) => {
      try {
        if (isMutationOperation(query) || isSubscriptionOperation(query)) {
          throw new Error(
            'expa_graphql_query only allows read-only queries. Use expa_graphql_mutation (with EXPA_ALLOW_MUTATIONS=true) for mutations.',
          );
        }
        const data = await ctx.graphqlClient.execute(query, variables ?? {}, {
          tokenOverride: ctx.getTokenOverride?.(),
        });
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );
}
