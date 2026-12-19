# Glossary

A shared reference for both **AIESEC domain acronyms** and **AI / Model Context Protocol (MCP) engineering terms** used in this repository.

---

## 1. AIESEC Terms

| Term | Meaning |
| :--- | :--- |
| **EXPA** | *Experience Portal for AIESEC* — internal CRM & operations platform (`expa.aiesec.org` v3, `www.expa-v4.aiesec.org` v4). |
| **GIS** | *Global Information System* — AIESEC's core backend (`gis-api.aiesec.org/graphql`). |
| **YOP** | *Youth Opportunities Portal* — public candidate portal (`aiesec.org`). |
| **POP** | *Partners Opportunities Portal* — partner/organization portal (`partners.aiesec.org`). |
| **MC** | *Member Committee* — national board/entity (e.g., MC Colombia = office ID `1551`). |
| **LC** | *Local Committee* — university/city-level committee. |
| **MCP** *(AIESEC)* | *Member Committee President* — **not** to be confused with *Model Context Protocol* (see below). |
| **GV / GTa / GTe** | AIESEC exchange programmes: Global Volunteer (`7`), Global Talent (`8`), Global Teacher (`9`). |
| **SU / APP / APD / RE / FI / CO** | Exchange funnel stages: Sign Up, Applied, Approved, Realized, Finished, Completed. |
| **E2E** | End-to-End analytics (tracking home-to-host funnel performance). |
| **NPS / LPS** | Net Promoter Score / Leadership Potential Score. |
| **LDA** | Leadership Development Assessment. |

---

## 2. AI, MCP & Architecture Terms

| Term | Meaning |
| :--- | :--- |
| **Model Context Protocol (MCP)** | Open standard allowing AI clients (Antigravity, Claude Desktop, Cursor, VS Code, n8n) to discover and invoke external tools safely. |
| **Minimal Tool Surface** | Exposing only a small set of general-purpose, composable tools instead of one tool per API endpoint, keeping prompt token usage low and making the server easier to maintain. |
| **Cloudflare Code Mode (`search` + `execute`)** | Pattern introduced by Cloudflare for massive APIs (2,500+ endpoints): collapse the API into **`search()`** (discover endpoint schemas on demand) and **`execute()`** (run generated code in a sandbox). This repo adapts the same idea for GraphQL—without requiring a V8/JS sandbox—via **`expa_schema`** (discover) and **`expa_query` / `expa_mutate`** (execute). |
| **stdio transport** | Local MCP communication over standard input/output (used by desktop AI clients via `npx` or `node`). |
| **Streamable HTTP transport** | Remote MCP communication over HTTP (`POST /mcp`), ideal for Docker, Dokploy, and n8n. |
| **OAuth 2.0 + PKCE (`S256`)** | Secure browser login flow using a one-time `code_verifier`/`code_challenge` pair and a local `127.0.0.1` callback. |
| **Facade Pattern** | Exposes one simple interface (`ExpaFacade`) over multiple underlying API clients (`ExpaGraphQLClient`, `ExpaAnalyticsClient`). |
| **Strategy + Factory Pattern** | Swappable authentication adapters (`TokenProvider`) selected dynamically at runtime (`createTokenProvider`). |
| **Adapter Pattern** | Wraps external APIs (GraphQL & Analytics REST v2) to normalize auth headers, retries, and error formats. |
| **Command + Decorator Pattern** | Each MCP tool acts as a uniform command wrapped with shared JSON serialization, error handling, and write-safety guards. |
