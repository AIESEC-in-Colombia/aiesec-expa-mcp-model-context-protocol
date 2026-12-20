# AIESEC EXPA Model Context Protocol Server

> **Terminology note:** In AIESEC, **MCP** means *Member Committee President*. Here, **Model Context Protocol** is the open AI tool standard ([modelcontextprotocol.io](https://modelcontextprotocol.io)). Both terms appear in the repo name for clarity and discoverability.

🇺🇸 **English** · 🇪🇸 [Español](docs/translations/README.es.md) · 🇧🇷 [Português](docs/translations/README.pt.md) · 🇫🇷 [Français](docs/translations/README.fr.md)

**Talk to your AIESEC EXPA data easily.** Created by AIESECers, for AIESECers: a simple, harness-agnostic **Model Context Protocol** server for AIESEC's **EXPA & GIS** ecosystem (`gis-api.aiesec.org/graphql` and `analytics.api.aiesec.org/v2`).

### Why Use This?
- **Ask questions in plain language:** Pull signups, applications, approvals, opportunities, and analytics without exporting CSVs or clicking through 10 filters.
- **Works with your AI tool:** Plug into Antigravity, Claude Desktop, Cursor, VS Code, or n8n.
- **Safe by default:** Read-only out of the box (`EXPA_ALLOW_MUTATIONS=false`), no passwords stored, and uses your own EXPA permissions.
- **Built for any entity worldwide:** MC or LC, anywhere in the global AIESEC network.

- **5-Tool Minimal Surface** (adapted from Cloudflare's *Code Mode* `search` + `execute` pattern): discover schemas with `expa_schema`, execute queries with `expa_query`, run guarded mutations with `expa_mutate` (`EXPA_ALLOW_MUTATIONS=false` by default), plus `expa_me` and `expa_analytics`.
- **4 Auth Adapters** (zero Playwright): **EXPA Login Popup** (`popup` — opens Chrome/Edge directly to EXPA, auto-captures & closes, zero copy-paste), **OAuth 2.0 PKCE** (`oauth`), **Static Token** (`token`), and **Remote Token Endpoint** (`remote`).

---

## Easiest Way to Install (No Technical Setup Needed)

Just **copy and paste this repository URL** into your AI chat or coding agent (Antigravity, Claude Desktop, Cursor, VS Code) and ask it to install it for you:

```text
Install and configure the AIESEC EXPA MCP server from https://github.com/AIESEC-in-Colombia/aiesec-expa-mcp-model-context-protocol
```

Your AI assistant will install what's needed and walk you through signing in with your own EXPA account.

---

## Manual Quick Start (2 Options)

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
- [Glossary](docs/glossary.md) — AIESEC acronyms, EXPA statuses, MCP concepts, and Cloudflare Code Mode explained

## Development (`pnpm`)

```bash
pnpm install
pnpm typecheck && pnpm lint && pnpm test:coverage && pnpm build
```

---

## Creator & Contributor

**Created by AIESECers, for AIESECers** — made with 💛💙❤️ from Colombia 🇨🇴 to all AIESECers in the world.

**Sergio Julian Zona Moreno** — Creator & Maintainer

[![GitHub](https://img.shields.io/badge/GitHub-%40SergioZona-181717?style=flat-square&logo=github)](https://github.com/SergioZona)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Sergio%20Julian%20Zona%20Moreno-0A66C2?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/sergio-julian-zona-moreno/?locale=es)

## License

**AIESEC Internal Source-Available License**
Copyright © 2026 **[AIESEC International Inc.](https://aiesec.org)**

- Free for AIESEC entities and AIESECers to use, modify, and contribute for official AIESEC activities.
- External or commercial reuse is not permitted without written permission.
- Full text: [LICENSE](LICENSE)
