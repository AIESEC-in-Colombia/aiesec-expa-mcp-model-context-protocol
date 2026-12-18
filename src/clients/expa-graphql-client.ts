import { normalizeToken, type TokenProvider } from '../auth/token-provider.js';

export interface GraphQLErrorItem {
  message: string;
  path?: Array<string | number>;
  extensions?: Record<string, unknown>;
}

export interface GraphQLResponse<T = unknown> {
  data?: T;
  errors?: GraphQLErrorItem[];
}

export class ExpaApiError extends Error {
  readonly status?: number;
  readonly graphqlErrors?: GraphQLErrorItem[];

  constructor(message: string, options?: { status?: number; graphqlErrors?: GraphQLErrorItem[] }) {
    super(message);
    this.name = 'ExpaApiError';
    this.status = options?.status;
    this.graphqlErrors = options?.graphqlErrors;
  }
}

export type FetchLike = typeof fetch;

export interface ExpaGraphQLClientOptions {
  graphqlUrl: string;
  tokenProvider: TokenProvider;
  fetchFn?: FetchLike;
}

function stripCommentsAndStrings(query: string): string {
  return query
    .replace(/#[^\n\r]*/g, ' ')
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .trim();
}

export function isMutationOperation(query: string): boolean {
  const cleaned = stripCommentsAndStrings(query);
  return /^\s*mutation\b/i.test(cleaned);
}

export function isSubscriptionOperation(query: string): boolean {
  const cleaned = stripCommentsAndStrings(query);
  return /^\s*subscription\b/i.test(cleaned);
}

function isAuthErrorResponse(status: number, errors?: GraphQLErrorItem[]): boolean {
  if (status === 401 || status === 403) return true;
  if (!errors?.length) return false;
  return errors.some((err) => {
    const msg = err.message.toLowerCase();
    return msg.includes('unauthorized') || msg.includes('unauthenticated') || msg.includes('invalid token');
  });
}

export class ExpaGraphQLClient {
  private readonly graphqlUrl: string;
  private readonly tokenProvider: TokenProvider;
  private readonly fetchFn: FetchLike;

  constructor(options: ExpaGraphQLClientOptions) {
    this.graphqlUrl = options.graphqlUrl;
    this.tokenProvider = options.tokenProvider;
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async execute<T = unknown>(
    query: string,
    variables: Record<string, unknown> = {},
    options?: { tokenOverride?: string },
  ): Promise<T> {
    const override = options?.tokenOverride ? normalizeToken(options.tokenOverride) : undefined;
    const token = override || (await this.tokenProvider.getToken());

    const firstAttempt = await this.sendRequest<T>(query, variables, token);
    if (firstAttempt.authError && !override && this.tokenProvider.canRefresh()) {
      this.tokenProvider.invalidate();
      const freshToken = await this.tokenProvider.getToken({ forceRefresh: true });
      const retryAttempt = await this.sendRequest<T>(query, variables, freshToken);
      return this.unwrapResponse(retryAttempt);
    }

    return this.unwrapResponse(firstAttempt);
  }

  private async sendRequest<T>(
    query: string,
    variables: Record<string, unknown>,
    token: string,
  ): Promise<{ status: number; payload: GraphQLResponse<T>; authError: boolean }> {
    const res = await this.fetchFn(this.graphqlUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token,
      },
      body: JSON.stringify({ query, variables }),
    });

    let payload: GraphQLResponse<T> = {};
    const text = await res.text();
    if (text) {
      try {
        payload = JSON.parse(text) as GraphQLResponse<T>;
      } catch {
        throw new ExpaApiError(`EXPA GraphQL returned non-JSON response (HTTP ${res.status}): ${text.slice(0, 200)}`, {
          status: res.status,
        });
      }
    }

    const authError = isAuthErrorResponse(res.status, payload.errors);
    return { status: res.status, payload, authError };
  }

  private unwrapResponse<T>(attempt: { status: number; payload: GraphQLResponse<T> }): T {
    if (attempt.status < 200 || attempt.status >= 300) {
      const msg = attempt.payload.errors?.map((e) => e.message).join('; ') || `HTTP ${attempt.status}`;
      throw new ExpaApiError(`EXPA GraphQL request failed: ${msg}`, {
        status: attempt.status,
        graphqlErrors: attempt.payload.errors,
      });
    }

    if (attempt.payload.errors?.length) {
      const msg = attempt.payload.errors.map((e) => e.message).join('; ');
      throw new ExpaApiError(`EXPA GraphQL error: ${msg}`, {
        status: attempt.status,
        graphqlErrors: attempt.payload.errors,
      });
    }

    if (attempt.payload.data === undefined) {
      throw new ExpaApiError('EXPA GraphQL response did not include a data field.', {
        status: attempt.status,
      });
    }

    return attempt.payload.data;
  }
}
