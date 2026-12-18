import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { errorResult, jsonResult, type ToolContext } from './tool-helpers.js';

export function registerAnalyticsTools(server: McpServer, ctx: ToolContext): void {
  server.tool(
    'expa_get_performance_analytics',
    'Get aggregated EXPA performance analytics counts (applications, approvals, realizations by programme) from analytics.api.aiesec.org/v2.',
    {
      office_id: z.number().int().describe('MC or LC entity ID (e.g. 1551 for Colombia, 1858 for Externado).'),
      start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
      end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
    },
    { readOnlyHint: true, openWorldHint: true },
    async ({ office_id, start_date, end_date }) => {
      try {
        const data = await ctx.analyticsClient.getPerformanceAnalytics(
          { officeId: office_id, startDate: start_date, endDate: end_date },
          { tokenOverride: ctx.getTokenOverride?.() },
        );
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );
}
