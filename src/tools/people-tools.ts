import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { errorResult, jsonResult, type ToolContext } from './tool-helpers.js';

const SEARCH_PEOPLE_QUERY = `
  query SearchPeople($page: Int, $perPage: Int, $filters: PeopleFilter, $q: String, $sort: String) {
    people(page: $page, per_page: $perPage, filters: $filters, q: $q, sort: $sort) {
      paging {
        total_items
        total_pages
        current_page
      }
      data {
        id
        full_name
        email
        status
        created_at
        opportunity_applications_count
        home_lc {
          id
          name
        }
        home_mc {
          id
          name
        }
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
    }
  }
`;

const GET_PERSON_QUERY = `
  query GetPerson($id: ID!) {
    getPerson(id: $id) {
      id
      full_name
      email
      dob
      status
      created_at
      opportunity_applications_count
      home_lc {
        id
        name
      }
      home_mc {
        id
        name
      }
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
  }
`;

const GET_PERSON_APPLICATIONS_QUERY = `
  query GetPersonApplications($id: ID!, $page: Int, $perPage: Int) {
    personApplications(id: $id, page: $page, per_page: $perPage) {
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
        }
      }
    }
  }
`;

export function registerPeopleTools(server: McpServer, ctx: ToolContext): void {
  server.tool(
    'expa_search_people',
    'Search EXPA signups / people with pagination and filters (MC, LC, registration date range, status, search query).',
    {
      page: z.number().int().min(1).default(1),
      per_page: z.number().int().min(1).max(100).default(25),
      mcs: z.array(z.number().int()).optional().describe('Member Committee IDs (e.g. [1551] for Colombia).'),
      home_committee: z.array(z.number().int()).optional().describe('Home Local Committee IDs (e.g. [1858] for Externado).'),
      registered_from: z.string().optional().describe('ISO-8601 start timestamp (e.g. 2026-01-01T00:00:00Z).'),
      registered_to: z.string().optional().describe('ISO-8601 end timestamp (e.g. 2026-12-31T23:59:59Z).'),
      statuses: z.array(z.string()).optional(),
      q: z.string().optional().describe('Free-text search query.'),
      sort: z.string().optional(),
    },
    { readOnlyHint: true, openWorldHint: true },
    async (args) => {
      try {
        const filters: Record<string, unknown> = {};
        if (args.mcs?.length) filters.mcs = args.mcs;
        if (args.home_committee?.length) filters.home_committee = args.home_committee;
        if (args.statuses?.length) filters.statuses = args.statuses;
        if (args.registered_from || args.registered_to) {
          filters.registered = {
            ...(args.registered_from ? { from: args.registered_from } : {}),
            ...(args.registered_to ? { to: args.registered_to } : {}),
          };
        }

        const data = await ctx.graphqlClient.execute(
          SEARCH_PEOPLE_QUERY,
          {
            page: args.page,
            perPage: args.per_page,
            filters: Object.keys(filters).length ? filters : undefined,
            q: args.q,
            sort: args.sort,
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
    'expa_get_person',
    'Get full profile details for a specific EXPA person by ID.',
    {
      id: z.union([z.string(), z.number()]).describe('EXPA Person ID.'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async ({ id }) => {
      try {
        const data = await ctx.graphqlClient.execute(
          GET_PERSON_QUERY,
          { id: String(id) },
          { tokenOverride: ctx.getTokenOverride?.() },
        );
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'expa_get_person_applications',
    'List opportunity applications submitted by a specific EXPA person.',
    {
      person_id: z.union([z.string(), z.number()]).describe('EXPA Person ID.'),
      page: z.number().int().min(1).default(1),
      per_page: z.number().int().min(1).max(100).default(25),
    },
    { readOnlyHint: true, openWorldHint: true },
    async ({ person_id, page, per_page }) => {
      try {
        const data = await ctx.graphqlClient.execute(
          GET_PERSON_APPLICATIONS_QUERY,
          { id: String(person_id), page, perPage: per_page },
          { tokenOverride: ctx.getTokenOverride?.() },
        );
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );
}
