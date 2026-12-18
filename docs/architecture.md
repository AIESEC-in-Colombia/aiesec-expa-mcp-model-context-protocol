# Architecture

## Overview

`aiesec-expa-mcp-model-context-protocol` follows a **Ports & Adapters** design:

1. **Auth Port (`TokenProvider`):**
   - `StaticTokenProvider`: wraps `EXPA_TOKEN` / `EXPA_ACCESS_TOKEN`, normalizing optional `Bearer ` prefixes.
   - `LoginTokenProvider`: automates `auth.aiesec.org/members/sign_in` -> `/members/password` -> `expa.aiesec.org` (`expa-v4-aiesec_token` cookie) using `playwright-core` (local Chromium or remote Browserless CDP). Includes in-memory + optional `0600` file cache, TTL expiration, `currentPerson` validation, and single-flight concurrency deduplication.
2. **API Clients (`src/clients/`):**
   - `ExpaGraphQLClient`: posts to `https://gis-api.aiesec.org/graphql` with `Authorization: <token>`. Automatically invalidates and retries once on `401/403` when using a refreshable `TokenProvider`.
   - `ExpaAnalyticsClient`: queries `https://analytics.api.aiesec.org/v2/applications/analyze.json` with `access_token`, `start_date`, `end_date`, and `performance_v3[office_id]`.
3. **MCP Server & Tools (`src/server.ts`, `src/tools/`):**
   - Registers read tools and (unless `EXPA_READ_ONLY=true`) write tools.
   - Write tools enforce `EXPA_ALLOW_MUTATIONS=true` at execution time.
4. **Transports (`src/transports/`):**
   - `stdio.ts`: `StdioServerTransport` (all diagnostics logged to `stderr`).
   - `http.ts`: `StreamableHTTPServerTransport` at `/mcp` + `GET /healthz`.
