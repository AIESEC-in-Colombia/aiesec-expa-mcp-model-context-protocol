import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { errorResult, jsonResult, type ToolContext } from './tool-helpers.js';

const SEARCH_APPLICATIONS_QUERY = `
  query SearchOpportunityApplications($page: Int, $perPage: Int, $filters: ApplicationFilter) {
    allOpportunityApplication(page: $page, per_page: $perPage, filters: $filters) {
      paging {
        total_items
        total_pages
        current_page
      }
      data {
        id
        status
        created_at
        date_an_signed
        date_approved
        date_realized
        experience_start_date
        experience_end_date
        person {
          id
          full_name
          email
          created_at
          contact_detail {
            phone
            country_code
          }
          lc_alignment {
            id
            keywords
          }
          latest_academic {
            organisation_name
          }
        }
        opportunity {
          id
          title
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
        }
      }
    }
  }
`;

const GET_APPLICATION_QUERY = `
  query GetOpportunityApplication($id: ID!) {
    getOpportunityApplication(id: $id) {
      id
      status
      created_at
      date_an_signed
      date_approved
      date_realized
      experience_start_date
      experience_end_date
      person {
        id
        full_name
        email
        home_lc {
          id
          name
        }
        contact_detail {
          phone
          country_code
        }
      }
      opportunity {
        id
        title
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
      }
    }
  }
`;

export function registerApplicationTools(server: McpServer, ctx: ToolContext): void {
  server.tool(
    'expa_search_applications',
    'Search EXPA opportunity applications by committee, status, programme (7=GV, 8=GTa, 9=GTe), and date range.',
    {
      page: z.number().int().min(1).default(1),
      per_page: z.number().int().min(1).max(100).default(25),
      person_home_lc: z.array(z.number().int()).optional(),
      person_home_mc: z.array(z.number().int()).optional(),
      opportunity_home_lc: z.array(z.number().int()).optional(),
      opportunity_home_mc: z.array(z.number().int()).optional(),
      statuses: z.array(z.string()).optional().describe('e.g. open, applied, accepted, approved, realized, finished, completed.'),
      programmes: z.array(z.number().int()).optional().describe('7=GV, 8=GTa, 9=GTe.'),
      date_field: z.enum(['created_at', 'date_approved', 'date_realized']).default('created_at'),
      date_from: z.string().optional().describe('ISO-8601 start timestamp.'),
      date_to: z.string().optional().describe('ISO-8601 end timestamp.'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async (args) => {
      try {
        const filters: Record<string, unknown> = {};
        if (args.person_home_lc?.length) filters.person_home_lc = args.person_home_lc;
        if (args.person_home_mc?.length) filters.person_home_mc = args.person_home_mc;
        if (args.opportunity_home_lc?.length) filters.opportunity_home_lc = args.opportunity_home_lc;
        if (args.opportunity_home_mc?.length) filters.opportunity_home_mc = args.opportunity_home_mc;
        if (args.statuses?.length) filters.statuses = args.statuses;
        if (args.programmes?.length) filters.programmes = args.programmes;
        if (args.date_from || args.date_to) {
          filters[args.date_field] = {
            ...(args.date_from ? { from: args.date_from } : {}),
            ...(args.date_to ? { to: args.date_to } : {}),
          };
        }

        const data = await ctx.graphqlClient.execute(
          SEARCH_APPLICATIONS_QUERY,
          {
            page: args.page,
            perPage: args.per_page,
            filters: Object.keys(filters).length ? filters : undefined,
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
    'expa_get_application',
    'Get full details for a specific EXPA opportunity application by ID.',
    {
      id: z.union([z.string(), z.number()]).describe('EXPA OpportunityApplication ID.'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async ({ id }) => {
      try {
        const data = await ctx.graphqlClient.execute(
          GET_APPLICATION_QUERY,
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
