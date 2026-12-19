import type { ExpaMcpConfig } from '../config.js';
import type { ExpaAnalyticsClient, PerformanceAnalyticsParams } from '../clients/expa-analytics-client.js';
import {
  ExpaGraphQLClient,
  isMutationOperation,
  isSubscriptionOperation,
} from '../clients/expa-graphql-client.js';

const CURRENT_PERSON_QUERY = `
  query CurrentPerson {
    currentPerson {
      id
      full_name
      email
      dob
      status
      home_lc { id name }
      home_mc { id name }
      current_positions {
        id
        role { name }
        office { id name }
      }
    }
  }
`;

const INTROSPECT_ROOT_QUERY = `
  query IntrospectRoot {
    __schema {
      queryType { fields { name description } }
      mutationType { fields { name description } }
    }
  }
`;

const INTROSPECT_TYPE_QUERY = `
  query IntrospectType($name: String!) {
    __type(name: $name) {
      name
      kind
      description
      fields {
        name
        description
        type { name kind ofType { name kind } }
      }
      inputFields {
        name
        description
        type { name kind ofType { name kind } }
      }
      enumValues { name description }
    }
  }
`;

export interface ExpaFacadeDeps {
  config: ExpaMcpConfig;
  graphqlClient: ExpaGraphQLClient;
  analyticsClient: ExpaAnalyticsClient;
  getTokenOverride?: () => string | undefined;
}

/**
 * Facade pattern: provides a single cohesive interface over EXPA's two real backend APIs
 * (gis-api.aiesec.org/graphql and analytics.api.aiesec.org/v2) with read/write guards.
 */
export class ExpaFacade {
  readonly config: ExpaMcpConfig;
  private readonly graphqlClient: ExpaGraphQLClient;
  private readonly analyticsClient: ExpaAnalyticsClient;
  private readonly getTokenOverride?: () => string | undefined;

  constructor(deps: ExpaFacadeDeps) {
    this.config = deps.config;
    this.graphqlClient = deps.graphqlClient;
    this.analyticsClient = deps.analyticsClient;
    this.getTokenOverride = deps.getTokenOverride;
  }

  private tokenOptions(): { tokenOverride?: string } {
    return { tokenOverride: this.getTokenOverride?.() };
  }

  private assertMutationsAllowed(): void {
    if (this.config.readOnly || !this.config.allowMutations) {
      throw new Error(
        'Write operations are disabled. Set EXPA_ALLOW_MUTATIONS=true (and EXPA_READ_ONLY=false) to enable EXPA mutations.',
      );
    }
  }

  async getCurrentPerson(): Promise<unknown> {
    return this.graphqlClient.execute(CURRENT_PERSON_QUERY, {}, this.tokenOptions());
  }

  async introspectSchema(typeName?: string): Promise<unknown> {
    if (typeName) {
      return this.graphqlClient.execute(INTROSPECT_TYPE_QUERY, { name: typeName }, this.tokenOptions());
    }
    return this.graphqlClient.execute(INTROSPECT_ROOT_QUERY, {}, this.tokenOptions());
  }

  async query(document: string, variables: Record<string, unknown> = {}): Promise<unknown> {
    if (isMutationOperation(document) || isSubscriptionOperation(document)) {
      throw new Error(
        'expa_query only allows read-only queries. Use expa_mutate (with EXPA_ALLOW_MUTATIONS=true) for mutations.',
      );
    }
    return this.graphqlClient.execute(document, variables, this.tokenOptions());
  }

  async mutate(document: string, variables: Record<string, unknown> = {}): Promise<unknown> {
    this.assertMutationsAllowed();
    if (!isMutationOperation(document)) {
      throw new Error('expa_mutate requires a GraphQL mutation operation.');
    }
    return this.graphqlClient.execute(document, variables, this.tokenOptions());
  }

  async getPerformanceAnalytics(params: PerformanceAnalyticsParams): Promise<unknown> {
    return this.analyticsClient.getPerformanceAnalytics(params, this.tokenOptions());
  }
}
