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

  it('serves /healthz, enforces auth, and handles /mcp + error routes', async () => {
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

    const base = `http://127.0.0.1:${handle.port}`;

    const health = await fetch(`${base}/healthz`);
    expect(health.status).toBe(200);
    const healthJson = (await health.json()) as { status: string; authMode: string };
    expect(healthJson.status).toBe('ok');
    expect(healthJson.authMode).toBe('static');

    const unauth = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(unauth.status).toBe(401);

    const badJson = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-bearer',
      },
      body: '{not-json',
    });
    expect(badJson.status).toBe(400);

    const methodNotAllowed = await fetch(`${base}/mcp`, {
      method: 'GET',
      headers: { Authorization: 'Bearer secret-bearer' },
    });
    expect(methodNotAllowed.status).toBe(405);

    const notFound = await fetch(`${base}/unknown`);
    expect(notFound.status).toBe(404);

    const initRes = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        Authorization: 'Bearer secret-bearer',
        'X-EXPA-Token': 'override-tok',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-03-26',
          capabilities: {},
          clientInfo: { name: 'test', version: '1.0.0' },
        },
      }),
    });
    expect(initRes.status).toBe(200);
  });
});
