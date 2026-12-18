import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { errorResult, jsonResult, type ToolContext } from './tool-helpers.js';

const SEARCH_OPPORTUNITIES_QUERY = `
  query SearchOpportunities($page: Int, $perPage: Int, $filters: OpportunityFilter, $q: String) {
    allOpportunity(page: $page, per_page: $perPage, filters: $filters, q: $q) {
      paging {
        total_items
        total_pages
        current_page
      }
      data {
        id
        title
        status
        location
        applications_close_date
        earliest_start_date
        latest_end_date
        programme {
          id
          short_name
        }
        host_lc {
          id
          name
        }
        home_mc {
          id
          name
        }
        branch {
          company {
            id
            name
          }
        }
      }
    }
  }
`;

const GET_OPPORTUNITY_QUERY = `
  query GetOpportunity($id: ID!) {
    getOpportunity(id: $id) {
      id
      title
      description
      status
      location
      applications_close_date
      earliest_start_date
      latest_end_date
      available_slots {
        id
        title
        status
      }
      programme {
        id
        short_name
      }
      host_lc {
        id
        name
      }
      home_mc {
        id
        name
      }
      branch {
        company {
          id
          name
        }
      }
    }
  }
`;

export function registerOpportunityTools(server: McpServer, ctx: ToolContext): void {
  server.tool(
    'expa_search_opportunities',
    'Search EXPA opportunities by programme (7=GV, 8=GTa, 9=GTe), committees, status, or search query.',
    {
      page: z.number().int().min(1).default(1),
      per_page: z.number().int().min(1).max(100).default(25),
      programmes: z.array(z.number().int()).optional(),
      committees: z.array(z.number().int()).optional(),
      statuses: z.array(z.string()).optional(),
      q: z.string().optional(),
      earliest_start_date: z.string().optional().describe('YYYY-MM-DD'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async (args) => {
      try {
        const filters: Record<string, unknown> = {};
        if (args.programmes?.length) filters.programmes = args.programmes;
        if (args.committees?.length) filters.committees = args.committees;
        if (args.statuses?.length) filters.statuses = args.statuses;
        if (args.earliest_start_date) filters.earliest_start_date = { from: args.earliest_start_date };

        const data = await ctx.graphqlClient.execute(
          SEARCH_OPPORTUNITIES_QUERY,
          {
            page: args.page,
            perPage: args.per_page,
            filters: Object.keys(filters).length ? filters : undefined,
            q: args.q,
          },
          { tokenOverride: ctx.getTokenOverride?.() },
        );
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'expa_get_opportunity',
    'Get full details for a specific EXPA opportunity by ID.',
    {
      id: z.union([z.string(), z.number()]).describe('EXPA Opportunity ID.'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async ({ id }) => {
      try {
        const data = await ctx.graphqlClient.execute(
          GET_OPPORTUNITY_QUERY,
          { id: String(id) },
          { tokenOverride: ctx.getTokenOverride?.() },
        );
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );
}
