# Architecture & Design Patterns

`aiesec-expa-mcp-model-context-protocol` applies classic **design patterns** to keep the codebase modular, extensible, and aligned with **Cloudflare's lean MCP tool-surface** recommendation.

## Design Patterns Used

1. **Strategy Pattern (`src/auth/`):** `TokenProvider` interface implemented by `StaticTokenProvider`, `OAuth2TokenProvider` (Authorization Code + PKCE), `InteractivePopupTokenProvider` (zero-config loopback popup), and `RemoteTokenProvider` (external token broker).
2. **Factory Method (`src/auth/create-token-provider.ts`):** Resolves the active `TokenProvider` from `EXPA_AUTH_MODE` and environment configuration.
3. **Adapter Pattern (`src/clients/`):**
   - `ExpaGraphQLClient` adapts `POST https://gis-api.aiesec.org/graphql` (auth header injection, error normalization, single automatic retry on `401/403` for refreshable providers).
   - `ExpaAnalyticsClient` adapts `GET https://analytics.api.aiesec.org/v2/applications/analyze.json`.
4. **Facade Pattern (`src/core/expa-facade.ts`):** `ExpaFacade` provides one cohesive API over both EXPA backends, encapsulating schema introspection, operation-type validation, and mutation safety guards.
5. **Command + Decorator Pattern (`src/tools/register-tools.ts`):** Registers a lean **5-tool surface** (`expa_me`, `expa_schema`, `expa_query`, `expa_analytics`, `expa_mutate`) where each handler is wrapped in a uniform `executeCommand` decorator for JSON serialization and error formatting.

## Transports (`src/transports/`)
- **`stdio.ts`:** `StdioServerTransport` (all diagnostics logged to `stderr`).
- **`http.ts`:** `StreamableHTTPServerTransport` at `/mcp` + `GET /healthz`.
