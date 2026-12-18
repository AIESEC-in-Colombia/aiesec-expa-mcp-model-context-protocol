# AIESEC EXPA Model Context Protocol Server

> **Note on terminology:** In AIESEC, **MCP** traditionally stands for *Member Committee President*. In this repository, **Model Context Protocol** refers to the open AI tool-integration standard ([modelcontextprotocol.io](https://modelcontextprotocol.io)). The repository and package are intentionally named `aiesec-expa-mcp-model-context-protocol` to avoid ambiguity across AIESEC entities.

A production-ready, harness-agnostic **Model Context Protocol** server for AIESEC's **EXPA / GIS** ecosystem (`gis-api.aiesec.org/graphql` and `analytics.api.aiesec.org/v2`). Built by **AIESEC in Colombia** and designed to be reusable by any AIESEC Member Committee (MC) or Local Committee (LC) worldwide.

---

## Features

- **Zero-Playwright Authentication Adapters (Ports & Adapters):**
  1. **Interactive Browser Popup (`popup`, default fallback):** Works out of the box for any AIESECer without an OAuth `client_id` or headless browser. Spins up a one-time `127.0.0.1` loopback server, opens your real browser to sign in on `expa.aiesec.org` (Google / Email / OTP), validates the token against `gis-api.aiesec.org`, and caches it (`0600`).
  2. **OAuth 2.0 Authorization Code + PKCE (`oauth`):** Standard `S256` PKCE flow with `127.0.0.1` loopback callback and `refresh_token` support (`EXPA_OAUTH_CLIENT_ID`).
  3. **Static Token Adapter (`token`):** Accepts `EXPA_TOKEN` / `EXPA_ACCESS_TOKEN` (`expa-v4-aiesec_token` or `Bearer <token>`).
  4. **Remote Token Endpoint (`remote`):** Fetches and caches tokens from an external HTTP endpoint (`EXPA_TOKEN_ENDPOINT`, e.g., an internal token broker or n8n `getAuthToken` webhook).
- **Dual Transport Layers:**
  1. **`stdio` (default):** Works out of the box with Antigravity, Claude Desktop, Cursor, VS Code, Claude Code, and `docker run -i --rm`.
  2. **Streamable HTTP (`--transport http`):** Exposes `/mcp` and `GET /healthz` for Docker, Dokploy, and n8n, with optional `MCP_HTTP_AUTH_TOKEN` bearer protection and per-request `X-EXPA-Token` header override.
- **Read + Write Tools with Defense-in-Depth:**
  - Read tools are enabled by default.
  - Write tools (`expa_update_person`, `expa_add_person_note`, `expa_update_application_status`, `expa_graphql_mutation`) are **disabled by default** (`EXPA_ALLOW_MUTATIONS=false`) and can be completely hidden from `tools/list` with `EXPA_READ_ONLY=true`.

---

## Stack Comparison: Why TypeScript + `@modelcontextprotocol/sdk`

| Dimension | TypeScript (`@modelcontextprotocol/sdk`) | Python (`FastMCP` + `uvx`) |
| :--- | :--- | :--- |
| **Zero-install distribution** | `npx -y @aiesec-co/aiesec-expa-mcp-model-context-protocol` | `uvx aiesec-expa-mcp` (requires `uv` installed) |
| **Playwright / CDP parity** | Native JS/TS Playwright matching n8n `getAuthToken` | Requires Python Playwright + asyncio loop |
| **Transports** | Built-in `StdioServerTransport` & `StreamableHTTPServerTransport` | Built-in stdio & HTTP/SSE |
| **Schema validation** | Strict `zod` schemas + TypeScript types | Pydantic + type hints |

---

## Available Tools

| Tool | Mode | Description |
| :--- | :--- | :--- |
| `expa_get_current_person` | Read | Current authenticated user profile, home LC/MC, and positions |
| `expa_introspect_schema` | Read | Inspect root Query/Mutation fields or any GraphQL `__type` |
| `expa_search_people` | Read | Search signups/people by MC, LC, registration dates, status, query |
| `expa_get_person` | Read | Get full profile details for a person by ID |
| `expa_get_person_applications` | Read | List opportunity applications for a person |
| `expa_search_applications` | Read | Search applications by LC/MC, status, programme (`7`=GV, `8`=GTa, `9`=GTe), dates |
| `expa_get_application` | Read | Get full details for an application by ID |
| `expa_search_opportunities` | Read | Search opportunities by programme, committees, status, query |
| `expa_get_opportunity` | Read | Get full details for an opportunity by ID |
| `expa_list_committees` | Read | List MCs and LCs with search/tag filters |
| `expa_get_lc_alignments` | Read | Get university/city LC alignments for an office ID (e.g. `1551` for Colombia) |
| `expa_get_performance_analytics` | Read | Aggregated analytics counts from `analytics.api.aiesec.org/v2` |
| `expa_graphql_query` | Read | Execute any read-only GraphQL query (rejects mutations/subscriptions) |
| `expa_update_person` | Write | Update fields on a person (`EXPA_ALLOW_MUTATIONS=true`) |
| `expa_add_person_note` | Write | Add a CRM note to a person (`EXPA_ALLOW_MUTATIONS=true`) |
| `expa_update_application_status` | Write | Transition application status (`EXPA_ALLOW_MUTATIONS=true` + `confirm: true`) |
| `expa_graphql_mutation` | Write | Execute any GraphQL mutation (`EXPA_ALLOW_MUTATIONS=true`) |

---

## Installation & Harness Configuration

### 1. Claude Desktop / Cursor / VS Code / Antigravity (`stdio` via `npx`)

```json
{
  "mcpServers": {
    "aiesec-expa": {
      "command": "npx",
      "args": ["-y", "@aiesec-co/aiesec-expa-mcp-model-context-protocol"],
      "env": {
        "EXPA_TOKEN": "your-expa-v4-aiesec_token"
      }
    }
  }
}
```

Using interactive browser popup (zero-config, no password stored):

```json
{
  "mcpServers": {
    "aiesec-expa": {
      "command": "npx",
      "args": ["-y", "@aiesec-co/aiesec-expa-mcp-model-context-protocol"],
      "env": {
        "EXPA_AUTH_MODE": "popup",
        "EXPA_ALLOW_MUTATIONS": "false"
      }
    }
  }
}
```

### 2. Docker (`stdio` or Streamable HTTP)

```bash
docker build -t aiesec-expa-mcp .
docker run -i --rm -e EXPA_TOKEN="your-token" aiesec-expa-mcp
```

Or run as a Streamable HTTP server (for Dokploy / n8n / remote clients):

```bash
docker compose up -d
```

Health check: `GET http://localhost:3000/healthz`  
MCP endpoint: `POST http://localhost:3000/mcp` (supports `Authorization: Bearer <MCP_HTTP_AUTH_TOKEN>` and per-request `X-EXPA-Token: <token>`).

---

## Development

```bash
pnpm install
pnpm typecheck
pnpm lint
pnpm test:coverage
pnpm build
```

## License

MIT — [AIESEC in Colombia](https://github.com/AIESEC-in-Colombia)
