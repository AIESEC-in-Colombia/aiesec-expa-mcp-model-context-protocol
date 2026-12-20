# Servidor Model Context Protocol para AIESEC EXPA

> **Nota de terminología:** En AIESEC, **MCP** significa *Member Committee President*. Aquí, **Model Context Protocol** es el estándar abierto para conectar clientes de IA con herramientas externas ([modelcontextprotocol.io](https://modelcontextprotocol.io)). Incluimos ambos términos en el nombre del repositorio para mayor claridad.

🇺🇸 [English](../../README.md) · 🇪🇸 **Español** · 🇧🇷 [Português](README.pt.md) · 🇫🇷 [Français](README.fr.md)

Un servidor **Model Context Protocol** ligero y multiplataforma para el ecosistema **EXPA y GIS** de AIESEC (`gis-api.aiesec.org/graphql` y `analytics.api.aiesec.org/v2`). Creado por **AIESEC en Colombia** para cualquier entidad de AIESEC en el mundo.

- **Superficie mínima de 5 herramientas** (inspirada en el enfoque *Code Mode* de Cloudflare: descubrir con `expa_schema` y ejecutar con `expa_query` / `expa_mutate`), más `expa_me` y `expa_analytics`. Las mutaciones están deshabilitadas por defecto (`EXPA_ALLOW_MUTATIONS=false`).
- **4 adaptadores de autenticación** (sin Playwright): **Popup interactivo en navegador** (`popup`), **OAuth 2.0 PKCE** (`oauth`), **Token estático** (`token`) y **Endpoint remoto de token** (`remote`).

---

## Inicio Rápido (2 Opciones)

### Opción 1: Servidor Local (`stdio` — Antigravity, Claude Desktop, Cursor, VS Code)

Agrega esto a la configuración MCP de tu cliente:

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

- Deja `EXPA_TOKEN` vacío para usar el **Popup interactivo en navegador** (guarda el token en `~/.aiesec-expa-mcp/token.json`).
- O pasa `"EXPA_TOKEN": "tu-expa-v4-aiesec_token"` directamente.
- O ejecuta `npx -y @aiesec-co/aiesec-expa-mcp-model-context-protocol login` para renovar tu sesión.

### Opción 2: Servidor Docker (Streamable HTTP — Dokploy, n8n, Clientes Remotos)

```bash
docker compose up -d
```

- **Health check:** `GET http://localhost:3000/healthz`
- **Endpoint MCP:** `POST http://localhost:3000/mcp` (soporta `Authorization: Bearer <MCP_HTTP_AUTH_TOKEN>` y `X-EXPA-Token` por petición).

---

## Documentación

- [Referencia de APIs](../api-reference.md) — endpoints, staging, módulos de EXPA v3/v4, filtros e IDs
- [Base de Conocimiento IM y Dev](../im-knowledge-base.md) — directorio del IM Hub, OAuth y guías oficiales
- [Resource Center y Data Files](../resource-center.md) — archivo histórico mensual de CSVs (2021–2026)
- [Arquitectura y Patrones de Diseño](../architecture.md) — diagrama y patrones aplicados
- [Glosario](../glossary.md) — acrónimos de AIESEC y términos de MCP / Cloudflare Code Mode

## Licencia y Créditos

**Creado por AIESECers, para AIESECers** — hecho con 💛💙❤️ desde Colombia 🇨🇴 para todos los AIESECers del mundo.

- **Sergio Julian Zona Moreno** — Creador y mantenedor · [GitHub (@SergioZona)](https://github.com/SergioZona) · [LinkedIn](https://www.linkedin.com/in/sergio-julian-zona-moreno/?locale=es)
- **Licencia:** AIESEC Internal Source-Available License — Copyright © 2026 **[AIESEC International Inc.](https://aiesec.org)** (uso exclusivo para actividades oficiales de AIESEC; los AIESECers pueden usar, modificar y contribuir). Ver [LICENSE](../../LICENSE).
