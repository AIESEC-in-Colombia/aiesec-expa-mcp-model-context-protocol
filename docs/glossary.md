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
| **MC** | *Member Committee* — national board/entity (find your office ID via `expa_me` or `allCommittees`). |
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

---

## 3. EXPA Statuses

*Source: [About EXPA Statuses (Official AIESEC Doc)](https://docs.google.com/document/d/1z4sctE2XZj8Y94YIOaRbbdphWcw8vG6dlOprL1xMaC8/edit?usp=drive_link)*

### People Statuses
| Status | Meaning |
| :--- | :--- |
| `Open` | Registered on `aiesec.org`, has not applied to any opportunities yet. |
| `Applied` | Applied to at least one opportunity. |
| `Accepted` | Accepted to an opportunity and has signed the acceptance note. |
| `Approved` | Confirmed for exchange, paid all fees, fulfilled all requirements, ready to go on exchange. |
| `Finished` | Completed the exchange experience, pending required standards delivery to be marked `Completed`. |
| `Completed` | Exchange experience completed and all required standards delivered. |
| `Deleted` | Account has been deleted. |

### Application Statuses
| Status | Meaning |
| :--- | :--- |
| `Open` | Initial open application / available opportunity state on `aiesec.org`. |
| `Accepted by Host` | Accepted by the hosting entity, pending EP signing the acceptance note. |
| `Accepted` | Accepted and EP has signed the acceptance note. |
| `Approved by Home` | Confirmed and fulfilled from home entity side, pending host entity approval. |
| `Approved by Host` | Confirmed and fulfilled from host entity side, pending home entity approval. |
| `Approved` | Confirmed by both sides, fees paid, requirements fulfilled, ready to go on exchange. |
| `Realized` | EP has started work and is currently on the exchange experience. |
| `Finished` | Experience ended, pending required standards delivery. |
| `Completed` | Experience ended and all required standards delivered. |
| `Rejected` | Did not pass one of the stages. |
| `Withdrawn` | EP withdrew their application. |
| `Declined` | EP declined to accept the experience. |
| `Acceptance Broken` / `Approval Broken` / `Realization Broken` | Corresponding stage was broken after being reached. |

### Opportunity Statuses
| Status | Meaning |
| :--- | :--- |
| `Open` | Published and visible on `aiesec.org`. |
| `Draft` | Not yet published on `aiesec.org`. |
| `Under Review` | Submitted for review prior to publishing (triggered from POP only). |
| `Removed` | Previously open, now unpublished from `aiesec.org`. |
| `Expired` | Close date has passed. |
| `All Openings Filled` | All openings for this opportunity have been filled. |
