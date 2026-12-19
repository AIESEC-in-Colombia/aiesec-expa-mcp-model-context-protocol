# Servidor Model Context Protocol para AIESEC EXPA

> **Nota de terminologia:** Na AIESEC, **MCP** significa *Member Committee President*. Aqui, **Model Context Protocol** é o padrão aberto para integrar ferramentas a agentes de IA ([modelcontextprotocol.io](https://modelcontextprotocol.io)). Ambos os termos estão no nome do repositório para evitar confusão.

🇺🇸 [English](../../README.md) · 🇪🇸 [Español](README.es.md) · 🇧🇷 **Português** · 🇫🇷 [Français](README.fr.md)

Um servidor **Model Context Protocol** leve e agnóstico para o ecossistema **EXPA e GIS** da AIESEC (`gis-api.aiesec.org/graphql` e `analytics.api.aiesec.org/v2`). Criado pela **AIESEC na Colômbia** para qualquer entidade da AIESEC no mundo.

- **Superfície mínima de 5 ferramentas** (inspirada no *Code Mode* da Cloudflare: descubra com `expa_schema` e execute com `expa_query` / `expa_mutate`), além de `expa_me` e `expa_analytics`. Mutações desativadas por padrão (`EXPA_ALLOW_MUTATIONS=false`).
- **4 adaptadores de autenticação** (sem Playwright): **Popup interativo no navegador** (`popup`), **OAuth 2.0 PKCE** (`oauth`), **Token estático** (`token`) e **Endpoint remoto** (`remote`).

---

## Início Rápido (2 Opções)

### Opção 1: Servidor Local (`stdio` — Antigravity, Claude Desktop, Cursor, VS Code)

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

### Opção 2: Servidor Docker (Streamable HTTP — Dokploy, n8n, Clientes Remotos)

```bash
docker compose up -d
```

- **Health check:** `GET http://localhost:3000/healthz`
- **Endpoint MCP:** `POST http://localhost:3000/mcp`

---

## Documentação

- [Referência de APIs](../api-reference.md)
- [Base de Conhecimento IM e Dev](../im-knowledge-base.md)
- [Resource Center e Data Files](../resource-center.md)
- [Arquitetura e Padrões de Projeto](../architecture.md)
- [Glossário](../glossary.md)

## Licença e Créditos

**Criado por AIESECers, para AIESECers** — feito com 💛💙❤️ da Colômbia 🇨🇴 para todos os AIESECers do mundo.

- **Sergio Julian Zona Moreno** — Criador e mantenedor · [GitHub (@SergioZona)](https://github.com/SergioZona) · [LinkedIn](https://www.linkedin.com/in/sergio-julian-zona-moreno/?locale=es)
- **Licença:** AIESEC Internal Source-Available License — Copyright © 2026 **[AIESEC International Inc.](https://aiesec.org)** (uso exclusivo para atividades oficiais da AIESEC; AIESECers podem usar, modificar e contribuir). Ver [LICENSE](../../LICENSE).
