# Architecture & Design Patterns

`aiesec-expa-mcp-model-context-protocol` follows a modular **Ports & Adapters** design paired with **classic design patterns** and **Cloudflare's lean MCP tool-surface** approach (5 composable tools covering all EXPA modules).

```mermaid
flowchart LR
  Client["AI Client / Harness\n(Antigravity, Claude, Cursor, n8n)"]
  subgraph Transports["Transports (src/transports/)"]
    Stdio["stdio.ts\n(Local Server)"]
    Http["http.ts\n(Streamable HTTP / Docker)"]
  end
  subgraph Tools["Command + Decorator (src/tools/)"]
    Reg["registerExpaTools()\nexpa_me | expa_schema | expa_query\nexpa_analytics | expa_mutate"]
  end
  Facade["Facade (src/core/)\nExpaFacade\n(schema + read/write guards)"]
  subgraph Adapters["Adapters (src/clients/)"]
    GQL["ExpaGraphQLClient\ngis-api.aiesec.org/graphql"]
    Rest["ExpaAnalyticsClient\nanalytics.api.aiesec.org/v2"]
  end
  subgraph Auth["Strategy + Factory (src/auth/)"]
    Factory["createTokenProvider()"]
    Static["StaticTokenProvider"]
    OAuth["OAuth2TokenProvider (PKCE)"]
    Popup["InteractivePopupTokenProvider"]
    Remote["RemoteTokenProvider"]
  end

  Client --> Stdio --> Reg
  Client --> Http --> Reg
  Reg --> Facade
  Facade --> GQL
  Facade --> Rest
  GQL --> Factory
  Rest --> Factory
  Factory --> Static
  Factory --> OAuth
  Factory --> Popup
  Factory --> Remote
```

## Design Patterns Applied

| Pattern | Location | Purpose |
| :--- | :--- | :--- |
| **Strategy** | `src/auth/` | Swappable `TokenProvider` implementations (`static`, `oauth`, `popup`, `remote`) with a common interface |
| **Factory Method** | `src/auth/create-token-provider.ts` | Instantiates the right `TokenProvider` from `EXPA_AUTH_MODE` and env vars |
| **Adapter** | `src/clients/` | Normalizes EXPA's GraphQL (`POST /graphql`) and REST (`GET /v2/applications/analyze.json`) APIs, error shapes, and single 401/403 retry |
| **Facade** | `src/core/expa-facade.ts` | Exposes one cohesive interface over both EXPA APIs with operation validation and mutation guards |
| **Command + Decorator** | `src/tools/register-tools.ts` | Wraps each of the 5 tool handlers in `executeCommand` for uniform JSON serialization and error formatting |

## Folder Structure

```text
src/
├── auth/        # Strategy + Factory: static, oauth (PKCE), popup, remote, token cache
├── clients/     # Adapters: GraphQL & Analytics v2 clients
├── core/        # Facade: ExpaFacade (read/write guards & schema discovery)
├── tools/       # Command + Decorator: 5 lean MCP tools
├── transports/  # stdio (local) and Streamable HTTP (Docker/remote)
├── config.ts    # Env & CLI flag loader
├── server.ts    # McpServer composition root
├── index.ts     # Library exports
└── cli.ts       # CLI entrypoint (`aiesec-expa-mcp`, `aiesec-expa-mcp login`)
```
