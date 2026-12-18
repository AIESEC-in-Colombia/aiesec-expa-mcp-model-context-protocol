import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { errorResult, jsonResult, type ToolContext } from './tool-helpers.js';

const LIST_COMMITTEES_QUERY = `
  query ListCommittees($page: Int, $perPage: Int, $q: String, $filters: CommitteeFilter) {
    committees(page: $page, per_page: $perPage, q: $q, filters: $filters) {
      paging {
        total_items
        total_pages
        current_page
      }
      data {
        id
        name
        tag
        parent {
          id
          name
        }
      }
    }
  }
`;

const GET_LC_ALIGNMENTS_QUERY = `
  query GetLcAlignments($officeId: Int!) {
    lcAlignments(office_id: $officeId) {
      id
      label
      keywords
      alignment_type
      lc {
        id
        name
      }
    }
  }
`;

export function registerCommitteeTools(server: McpServer, ctx: ToolContext): void {
  server.tool(
    'expa_list_committees',
    'List AIESEC committees (MCs and LCs) with optional search query or tag filter.',
    {
      page: z.number().int().min(1).default(1),
      per_page: z.number().int().min(1).max(100).default(50),
      q: z.string().optional().describe('Search by committee name (e.g. "Colombia", "Externado").'),
      tag: z.string().optional().describe('Committee tag (e.g. "MC", "LC").'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async ({ page, per_page, q, tag }) => {
      try {
        const filters = tag ? { tag } : undefined;
        const data = await ctx.graphqlClient.execute(
          LIST_COMMITTEES_QUERY,
          { page, perPage: per_page, q, filters },
          { tokenOverride: ctx.getTokenOverride?.() },
        );
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.tool(
    'expa_get_lc_alignments',
    'Get university / city LC alignments for an office ID (e.g. 1551 for MC Colombia).',
    {
      office_id: z.number().int().describe('MC or LC office ID (e.g. 1551 for Colombia).'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async ({ office_id }) => {
      try {
        const data = await ctx.graphqlClient.execute(
          GET_LC_ALIGNMENTS_QUERY,
          { officeId: office_id },
          { tokenOverride: ctx.getTokenOverride?.() },
        );
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );
}
