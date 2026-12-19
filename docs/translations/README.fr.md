# Serveur Model Context Protocol pour AIESEC EXPA

> **Note de terminologie :** Dans AIESEC, **MCP** signifie *Member Committee President*. Ici, **Model Context Protocol** désigne le standard ouvert permettant aux clients IA d'utiliser des outils externes ([modelcontextprotocol.io](https://modelcontextprotocol.io)).

🇺🇸 [English](../../README.md) · 🇪🇸 [Español](README.es.md) · 🇧🇷 [Português](README.pt.md) · 🇫🇷 **Français**

Un serveur **Model Context Protocol** léger et agnostique pour l'écosystème **EXPA & GIS** d'AIESEC (`gis-api.aiesec.org/graphql` et `analytics.api.aiesec.org/v2`). Créé par **AIESEC en Colombie** pour toutes les entités AIESEC dans le monde.

- **Surface minimale de 5 outils** (inspirée du *Code Mode* de Cloudflare : découvrir avec `expa_schema`, exécuter avec `expa_query` / `expa_mutate`), plus `expa_me` et `expa_analytics`. Mutations désactivées par défaut (`EXPA_ALLOW_MUTATIONS=false`).
- **4 adaptateurs d'authentification** (sans Playwright) : **Popup interactive navigateur** (`popup`), **OAuth 2.0 PKCE** (`oauth`), **Jeton statique** (`token`) et **Endpoint distant** (`remote`).

---

## Démarrage Rapide (2 Options)

### Option 1 : Serveur Local (`stdio` — Antigravity, Claude Desktop, Cursor, VS Code)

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

### Option 2 : Serveur Docker (Streamable HTTP — Dokploy, n8n, Clients Distants)

```bash
docker compose up -d
```

- **Health check :** `GET http://localhost:3000/healthz`
- **Endpoint MCP :** `POST http://localhost:3000/mcp`

---

## Documentation

- [Référence API](../api-reference.md)
- [Base de Connaissances IM & Dev](../im-knowledge-base.md)
- [Resource Center & Data Files](../resource-center.md)
- [Architecture & Design Patterns](../architecture.md)
- [Glossaire](../glossary.md)

## Licence & Crédits

**Créé par des AIESECers, pour les AIESECers** — fait avec 💛💙❤️ depuis la Colombie 🇨🇴 pour tous les AIESECers du monde.

- **Sergio Julian Zona Moreno** — Créateur et mainteneur · [GitHub (@SergioZona)](https://github.com/SergioZona) · [LinkedIn](https://www.linkedin.com/in/sergio-julian-zona-moreno/?locale=es)
- **Licence :** AIESEC Internal Source-Available License — Copyright © 2026 **[AIESEC International Inc.](https://aiesec.org)** (usage exclusif pour les activités officielles d'AIESEC ; les AIESECers peuvent utiliser, modifier et contribuer). Voir [LICENSE](../../LICENSE).
