import { AsyncLocalStorage } from 'node:async_hooks';
import http from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { TokenProviderMode } from '../auth/token-provider.js';
import type { ExpaMcpConfig } from '../config.js';
import type { ExpaAnalyticsClient } from '../clients/expa-analytics-client.js';
import type { ExpaGraphQLClient } from '../clients/expa-graphql-client.js';
import { createExpaMcpServer } from '../server.js';

export const requestTokenStorage = new AsyncLocalStorage<string | undefined>();

export interface HttpServerHandle {
  server: http.Server;
  port: number;
  host: string;
  close: () => Promise<void>;
}

function isAuthorized(req: http.IncomingMessage, expectedToken?: string): boolean {
  if (!expectedToken) return true;
  const auth = req.headers.authorization;
  if (!auth) return false;
  const trimmed = auth.trim();
  if (!trimmed.toLowerCase().startsWith('bearer ')) return false;
  return trimmed.slice(7).trim() === expectedToken;
}

export function createHttpMcpServer(deps: {
  config: ExpaMcpConfig;
  authMode: TokenProviderMode;
  graphqlClient: ExpaGraphQLClient;
  analyticsClient: ExpaAnalyticsClient;
}): http.Server {
  const { config, authMode, graphqlClient, analyticsClient } = deps;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

    if (req.method === 'GET' && url.pathname === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          status: 'ok',
          authMode,
          readOnly: config.readOnly,
          mutationsEnabled: !config.readOnly && config.allowMutations,
        }),
      );
      return;
    }

    if (url.pathname === '/mcp') {
      if (!isAuthorized(req, config.httpAuthToken)) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Unauthorized' }));
        return;
      }

      if (req.method === 'POST') {
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        let body: unknown;
        try {
          body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid JSON body' }));
          return;
        }

        const headerToken = typeof req.headers['x-expa-token'] === 'string'
          ? req.headers['x-expa-token']
          : undefined;

        const mcpServer = createExpaMcpServer({
          config,
          graphqlClient,
          analyticsClient,
          getTokenOverride: () => requestTokenStorage.getStore(),
        });

        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined,
        });

        res.on('close', () => {
          void transport.close();
          void mcpServer.close();
        });

        await requestTokenStorage.run(headerToken, async () => {
          await mcpServer.connect(transport);
          await transport.handleRequest(req, res, body);
        });
        return;
      }

      res.writeHead(405, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Method not allowed. Use POST /mcp.' }));
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  });
}

export async function startHttpTransport(deps: {
  config: ExpaMcpConfig;
  authMode: TokenProviderMode;
  graphqlClient: ExpaGraphQLClient;
  analyticsClient: ExpaAnalyticsClient;
}): Promise<HttpServerHandle> {
  const server = createHttpMcpServer(deps);
  await new Promise<void>((resolve) => {
    server.listen(deps.config.httpPort, deps.config.httpHost, () => resolve());
  });
  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : deps.config.httpPort;
  console.error(
    `[aiesec-expa-mcp] Streamable HTTP listening on http://${deps.config.httpHost}:${actualPort}/mcp`,
  );

  return {
    server,
    port: actualPort,
    host: deps.config.httpHost,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}
