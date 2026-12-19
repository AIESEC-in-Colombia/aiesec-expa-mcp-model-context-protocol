# AIESEC EXPA Model Context Protocol Server

> **Terminology note:** In AIESEC, **MCP** means *Member Committee President*. Here, **Model Context Protocol** is the open AI tool standard ([modelcontextprotocol.io](https://modelcontextprotocol.io)). Both terms appear in the repo name for clarity and discoverability.

🇺🇸 **English** · 🇪🇸 [Español](docs/i18n/README.es.md) · 🇧🇷 [Português](docs/i18n/README.pt.md) · 🇫🇷 [Français](docs/i18n/README.fr.md)

A lightweight, harness-agnostic **Model Context Protocol** server for AIESEC's **EXPA & GIS** ecosystem (`gis-api.aiesec.org/graphql` and `analytics.api.aiesec.org/v2`). Built by **AIESEC in Colombia** for any AIESEC entity worldwide.

- **5-Tool Minimal Surface** (adapted from Cloudflare's *Code Mode* `search` + `execute` pattern): discover schemas with `expa_schema`, execute queries with `expa_query`, run guarded mutations with `expa_mutate` (`EXPA_ALLOW_MUTATIONS=false` by default), plus `expa_me` and `expa_analytics`.
- **4 Auth Adapters** (zero Playwright): **Interactive Browser Popup** (`popup`), **OAuth 2.0 PKCE** (`oauth`), **Static Token** (`token`), and **Remote Token Endpoint** (`remote`).

---

## Quick Start (2 Options)

### Option 1: Local Server (`stdio` — Antigravity, Claude Desktop, Cursor, VS Code)

Add this to your client's MCP config:

```json
{
  "mcpServers": {
    "aiesec-expa": {
      "command": "npx",
      "args": ["-y", "@aiesec-co/aiesec-expa-mcp-model-context-protocol"],
      "env": {
        "EXPA_AUTH_MODE": "auto",
        "EXPA_ALLOW_MUTATIONS": "false"
      }
    }
  }
}
```

- Leave `EXPA_TOKEN` empty to use the **Interactive Browser Popup** (caches token at `~/.aiesec-expa-mcp/token.json`).
- Or pass `"EXPA_TOKEN": "your-expa-v4-aiesec_token"` directly.
- Or run `npx -y @aiesec-co/aiesec-expa-mcp-model-context-protocol login` anytime to refresh your local session.

### Option 2: Docker Server (Streamable HTTP — Dokploy, n8n, Remote Clients)

```bash
docker compose up -d
```

- **Health check:** `GET http://localhost:3000/healthz`
- **MCP endpoint:** `POST http://localhost:3000/mcp` (supports `Authorization: Bearer <MCP_HTTP_AUTH_TOKEN>` and per-request `X-EXPA-Token`).
- Copy `.env.example` to `.env` to configure `EXPA_TOKEN`, `EXPA_TOKEN_ENDPOINT`, or `EXPA_ALLOW_MUTATIONS`.

---

## Documentation

- [API Reference](docs/api-reference.md) — endpoints, staging URLs, live EXPA modules, filters, and IDs
- [IM & Developer Knowledge Base](docs/im-knowledge-base.md) — curated directory of IM Hub, OAuth, dev guides, and EXPA links
- [Resource Center & Global Data Files](docs/resource-center.md) — monthly bulk CSV archive (2021–2026) and EXPA Resource Center directory
- [Architecture & Design Patterns](docs/architecture.md) — diagram, Strategy/Factory/Adapter/Facade/Command patterns, folder structure
- [Glossary](docs/glossary.md) — AIESEC acronyms, MCP concepts, and Cloudflare Code Mode explained

## Development (`pnpm`)

```bash
pnpm install
pnpm typecheck && pnpm lint && pnpm test:coverage && pnpm build
```

## License

MIT — [AIESEC in Colombia](https://github.com/AIESEC-in-Colombia)
