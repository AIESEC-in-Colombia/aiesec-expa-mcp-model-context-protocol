import { normalizeToken, type TokenProvider } from '../auth/token-provider.js';
import { stripTrailingSlashes } from '../config.js';
import { ExpaApiError, type FetchLike } from './expa-graphql-client.js';

export interface ExpaAnalyticsClientOptions {
  analyticsUrl: string;
  tokenProvider: TokenProvider;
  fetchFn?: FetchLike;
}

export interface PerformanceAnalyticsParams {
  officeId: number;
  startDate: string;
  endDate: string;
}

export class ExpaAnalyticsClient {
  private readonly analyticsUrl: string;
  private readonly tokenProvider: TokenProvider;
  private readonly fetchFn: FetchLike;

  constructor(options: ExpaAnalyticsClientOptions) {
    this.analyticsUrl = stripTrailingSlashes(options.analyticsUrl);
    this.tokenProvider = options.tokenProvider;
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async getPerformanceAnalytics<T = unknown>(
    params: PerformanceAnalyticsParams,
    options?: { tokenOverride?: string },
  ): Promise<T> {
    const override = options?.tokenOverride ? normalizeToken(options.tokenOverride) : undefined;
    const token = override || (await this.tokenProvider.getToken());

    const firstRes = await this.sendAnalyticsRequest(params, token);
    if ((firstRes.status === 401 || firstRes.status === 403) && !override && this.tokenProvider.canRefresh()) {
      this.tokenProvider.invalidate();
      const freshToken = await this.tokenProvider.getToken({ forceRefresh: true });
      const retryRes = await this.sendAnalyticsRequest(params, freshToken);
      return this.unwrapAnalyticsResponse<T>(retryRes);
    }

    return this.unwrapAnalyticsResponse<T>(firstRes);
  }

  private async sendAnalyticsRequest(params: PerformanceAnalyticsParams, token: string): Promise<Response> {
    const url = new URL(`${this.analyticsUrl}/applications/analyze.json`);
    url.searchParams.set('access_token', token);
    url.searchParams.set('start_date', params.startDate);
    url.searchParams.set('end_date', params.endDate);
    url.searchParams.set('performance_v3[office_id]', String(params.officeId));

    return this.fetchFn(url.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
  }

  private async unwrapAnalyticsResponse<T>(res: Response): Promise<T> {
    const text = await res.text();
    if (!res.ok) {
      throw new ExpaApiError(`EXPA Analytics API failed (HTTP ${res.status}): ${text.slice(0, 200)}`, {
        status: res.status,
      });
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new ExpaApiError(`EXPA Analytics API returned non-JSON response: ${text.slice(0, 200)}`, {
        status: res.status,
      });
    }
  }
}
