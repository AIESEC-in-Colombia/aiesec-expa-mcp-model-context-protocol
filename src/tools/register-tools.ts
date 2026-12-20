import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { ExpaFacade } from '../core/expa-facade.js';

function jsonResult(data: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

function errorResult(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return {
    isError: true,
    content: [
      {
        type: 'text' as const,
        text: `Error: ${message}`,
      },
    ],
  };
}

/**
 * Decorator helper: wraps every command handler with uniform JSON serialization and error handling.
 */
async function executeCommand(action: () => Promise<unknown>) {
  try {
    return jsonResult(await action());
  } catch (err) {
    return errorResult(err);
  }
}

/**
 * Registers the lean 5-tool EXPA Model Context Protocol surface (Cloudflare Code-Mode inspired):
 *  - expa_me: current user profile & positions
 *  - expa_schema: live GIS GraphQL schema discovery (root fields or specific __type)
 *  - expa_query: read-only GraphQL execution across all EXPA modules
 *  - expa_analytics: REST v2 performance analytics (/v2/applications/analyze.json)
 *  - expa_mutate: guarded GraphQL mutation execution (hidden when EXPA_READ_ONLY=true)
 */
export function registerExpaTools(server: McpServer, facade: ExpaFacade): void {
  server.tool(
    'expa_me',
    'Get the currently authenticated EXPA user profile, home LC/MC, and active positions.',
    {},
    { readOnlyHint: true, openWorldHint: true },
    async () => executeCommand(() => facade.getCurrentPerson()),
  );

  server.tool(
    'expa_schema',
    'Discover the live EXPA GIS GraphQL schema. Omit type_name to list root Query and Mutation fields, or pass type_name (e.g. "PeopleFilter", "ApplicationFilter", "Opportunity", "Organisation", "Position", "Event") to inspect its fields.',
    {
      type_name: z
        .string()
        .min(1)
        .optional()
        .describe('GraphQL type name to inspect.'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async ({ type_name }) => executeCommand(() => facade.introspectSchema(type_name)),
  );

  server.tool(
    'expa_query',
    'Execute a read-only GraphQL query against gis-api.aiesec.org/graphql (covers People, Applications, Opportunities, Organizations, Committees, Positions, Member Leads, Events, and v4 Analytics). Rejects mutations and subscriptions.',
    {
      query: z.string().min(1).describe('GraphQL query document.'),
      variables: z.record(z.string(), z.unknown()).optional().describe('Optional GraphQL variables object.'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async ({ query, variables }) => executeCommand(() => facade.query(query, variables)),
  );

  server.tool(
    'expa_analytics',
    'Get aggregated EXPA performance analytics stage counts (Sign up, Applications, Accepted, Approvals, Realizations, Finished, Completed) from analytics.api.aiesec.org/v2/applications/analyze.json.',
    {
      office_id: z.number().int().describe('MC or LC entity ID (e.g. 1626 for AIESEC International, or your MC/LC office ID from expa_me).'),
      start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
      end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async ({ office_id, start_date, end_date }) =>
      executeCommand(() =>
        facade.getPerformanceAnalytics({
          officeId: office_id,
          startDate: start_date,
          endDate: end_date,
        }),
      ),
  );

  if (!facade.config.readOnly) {
    server.tool(
      'expa_mutate',
      'Execute a GraphQL mutation against gis-api.aiesec.org/graphql. Requires EXPA_ALLOW_MUTATIONS=true (and EXPA_READ_ONLY=false).',
      {
        mutation: z.string().min(1).describe('GraphQL mutation document.'),
        variables: z.record(z.string(), z.unknown()).optional().describe('Optional GraphQL variables object.'),
      },
      { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
      async ({ mutation, variables }) => executeCommand(() => facade.mutate(mutation, variables)),
    );
  }
}
