import type { ExpaMcpConfig } from '../config.js';
import type { ExpaAnalyticsClient } from '../clients/expa-analytics-client.js';
import type { ExpaGraphQLClient } from '../clients/expa-graphql-client.js';

export interface ToolContext {
  config: ExpaMcpConfig;
  graphqlClient: ExpaGraphQLClient;
  analyticsClient: ExpaAnalyticsClient;
  getTokenOverride?: () => string | undefined;
}

export function jsonResult(data: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

export function errorResult(error: unknown) {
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

export function assertMutationsAllowed(config: ExpaMcpConfig): void {
  if (config.readOnly || !config.allowMutations) {
    throw new Error(
      'Write operations are disabled. Set EXPA_ALLOW_MUTATIONS=true (and EXPA_READ_ONLY=false) to enable EXPA mutations.',
    );
  }
}
