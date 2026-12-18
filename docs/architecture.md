# Architecture

## Overview

`aiesec-expa-mcp-model-context-protocol` follows a **Ports & Adapters** design:

1. **Auth Port (`TokenProvider`):**
   - `StaticTokenProvider`: wraps `EXPA_TOKEN` / `EXPA_ACCESS_TOKEN`, normalizing optional `Bearer ` prefixes.
   - `OAuth2TokenProvider`: standard OAuth 2.0 Authorization Code + PKCE (`S256`) with `127.0.0.1` loopback callback, `0600` cache, and `refresh_token` support.
   - `InteractivePopupTokenProvider`: zero-config `127.0.0.1` loopback helper that opens the user's real browser to sign in on `expa.aiesec.org` (Google / Email / OTP), validates via `currentPerson`, and caches (`0600`).
   - `RemoteTokenProvider`: fetches and caches tokens from an external HTTP endpoint (`EXPA_TOKEN_ENDPOINT`).
2. **API Clients (`src/clients/`):**
   - `ExpaGraphQLClient`: posts to `https://gis-api.aiesec.org/graphql` with `Authorization: <token>`. Automatically invalidates and retries once on `401/403` when using a refreshable `TokenProvider`.
   - `ExpaAnalyticsClient`: queries `https://analytics.api.aiesec.org/v2/applications/analyze.json` with `access_token`, `start_date`, `end_date`, and `performance_v3[office_id]`.
3. **MCP Server & Tools (`src/server.ts`, `src/tools/`):**
   - Registers read tools and (unless `EXPA_READ_ONLY=true`) write tools.
   - Write tools enforce `EXPA_ALLOW_MUTATIONS=true` at execution time.
4. **Transports (`src/transports/`):**
   - `stdio.ts`: `StdioServerTransport` (all diagnostics logged to `stderr`).
   - `http.ts`: `StreamableHTTPServerTransport` at `/mcp` + `GET /healthz`.
