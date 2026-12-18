#!/usr/bin/env node
import { createTokenProvider } from './auth/create-token-provider.js';
import { ExpaAnalyticsClient } from './clients/expa-analytics-client.js';
import { ExpaGraphQLClient } from './clients/expa-graphql-client.js';
import { loadConfig } from './config.js';
import { createExpaMcpServer } from './server.js';
import { startHttpTransport } from './transports/http.js';
import { startStdioTransport } from './transports/stdio.js';

function printHelp(): void {
  console.error(`aiesec-expa-mcp-model-context-protocol (aiesec-expa-mcp)

Usage:
  aiesec-expa-mcp [command] [options]

Commands:
  login                     Run interactive browser / OAuth login and cache token

Options:
  --transport <stdio|http>  Transport mode (default: stdio)
  --host <host>             HTTP bind host (default: 127.0.0.1)
  --port <port>             HTTP bind port (default: 3000)
  --read-only               Hide write tools from tools/list
  --allow-mutations         Enable write tools and GraphQL mutations
  --help, -h                Show this help message
`);
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) {
    printHelp();
    process.exit(0);
  }

  const config = loadConfig(process.env, argv);
  const tokenProvider = createTokenProvider(config);

  if (argv[0] === 'login') {
    await tokenProvider.getToken({ forceRefresh: true });
    console.error(`[aiesec-expa-mcp] Authenticated (${tokenProvider.getMode()}) and cached token.`);
    process.exit(0);
  }

  const graphqlClient = new ExpaGraphQLClient({
    graphqlUrl: config.graphqlUrl,
    tokenProvider,
  });

  const analyticsClient = new ExpaAnalyticsClient({
    analyticsUrl: config.analyticsUrl,
    tokenProvider,
  });

  if (config.transport === 'http') {
    const handle = await startHttpTransport({
      config,
      authMode: tokenProvider.getMode(),
      graphqlClient,
      analyticsClient,
    });
    const shutdown = () => {
      void handle.close().then(() => process.exit(0));
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    return;
  }

  const server = createExpaMcpServer({
    config,
    graphqlClient,
    analyticsClient,
  });
  await startStdioTransport(server);
}

main().catch((err) => {
  console.error('[aiesec-expa-mcp] Fatal error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
