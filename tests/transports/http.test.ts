import { afterEach, describe, expect, it } from 'vitest';
import { StaticTokenProvider } from '../../src/auth/static-token-provider.js';
import { ExpaAnalyticsClient } from '../../src/clients/expa-analytics-client.js';
import { ExpaGraphQLClient } from '../../src/clients/expa-graphql-client.js';
import { loadConfig } from '../../src/config.js';
import { startHttpTransport, type HttpServerHandle } from '../../src/transports/http.js';

describe('Streamable HTTP Transport', () => {
  let handle: HttpServerHandle | undefined;

  afterEach(async () => {
    if (handle) {
      await handle.close();
      handle = undefined;
    }
  });

  it('serves /healthz and enforces MCP_HTTP_AUTH_TOKEN on /mcp', async () => {
    const config = loadConfig({
      EXPA_TOKEN: 'tok',
      EXPA_TRANSPORT: 'http',
      MCP_HTTP_PORT: '0',
      MCP_HTTP_AUTH_TOKEN: 'secret-bearer',
    });
    const tokenProvider = new StaticTokenProvider('tok');
    handle = await startHttpTransport({
      config,
      authMode: 'static',
      graphqlClient: new ExpaGraphQLClient({ graphqlUrl: config.graphqlUrl, tokenProvider }),
      analyticsClient: new ExpaAnalyticsClient({ analyticsUrl: config.analyticsUrl, tokenProvider }),
    });

    const health = await fetch(`http://127.0.0.1:${handle.port}/healthz`);
    expect(health.status).toBe(200);
    const healthJson = (await health.json()) as { status: string; authMode: string };
    expect(healthJson.status).toBe('ok');
    expect(healthJson.authMode).toBe('static');

    const unauth = await fetch(`http://127.0.0.1:${handle.port}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(unauth.status).toBe(401);
  });
});
