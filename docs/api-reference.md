# AIESEC EXPA & GIS API Reference

This document maps what each AIESEC API provides, how authentication works, the modules discovered via live exploration of EXPA v3 (`expa.aiesec.org`) and v4 (`www.expa-v4.aiesec.org`), and official references from the **AIESEC IM Hub**.

---

## 1. The Two Core APIs

EXPA's entire frontend runs on just **two backend APIs** (plus a static changelog CDN):

| API | Endpoint | Method | What You Can Access |
| :--- | :--- | :--- | :--- |
| **GIS GraphQL API** | `https://gis-api.aiesec.org/graphql` | `POST` | People, Applications, Opportunities, Organizations, Committees, Positions, Member Leads, Events, LC Alignments, and v4 Analytics |
| **Analytics REST API v2** | `https://analytics.api.aiesec.org/v2/applications/analyze.json` | `GET` | Aggregated funnel stage counts (`Sign up`, `Applications`, `Accepted by Host`, `Approvals`, `Realizations`, `Remote Realizations`, `Finished`, `Completed`) |
| **Updates CDN** | `https://cdn-expa.aiesec.org/expa-latest-updates.json` | `GET` | Public EXPA release notes (no auth required) |

### Production vs Staging Environments

| Service | Production | Staging |
| :--- | :--- | :--- |
| **YOP** | `https://aiesec.org` | `https://staging.aiesec.org` |
| **EXPA** | `https://expa.aiesec.org` / `https://www.expa-v4.aiesec.org` | `https://expa-staging.aiesec.org` |
| **POP** | `https://partners.aiesec.org` | `https://pop-staging.aiesec.org` |
| **Auth** | `https://auth.aiesec.org` | `https://auth-staging.aiesec.org` |
| **GraphQL API** | `https://gis-api.aiesec.org/graphql` | `https://staging-jruby.aiesec.org/graphql` |

*(To request staging access, create a YOP staging account and email `vpis@ai.aiesec.org`.)*

---

## 2. Live EXPA Modules & UI Coverage

| Module | Host / Route | Backend API | Notable Filters / Views |
| :--- | :--- | :--- | :--- |
| **Dashboard** | `expa.aiesec.org/` | GraphQL + Updates CDN | Quick links, announcements |
| **People** | `www.expa-v4.aiesec.org/people` | GraphQL | 23 filters (`Signed Up On`, `Committee`, `Status`, `Lead Alignment`, `Campaign Tag`, `AIESECer`, `Tags`, etc.) |
| **Applications** | `www.expa-v4.aiesec.org/applications` | GraphQL | 34 filters (`Date EP Applied`, `Date Marked Approved`, `Date Marked Realized`, `Opportunity Committee`, `EP's Committee`, `Product`, `SDG`, etc.) |
| **Opportunities** | `www.expa-v4.aiesec.org/opportunities` | GraphQL | 25 filters (`Earliest Start Date`, `Committee`, `Status`, `Product`, `Application Close Date`, `Organisations`, `Work Field`, etc.) |
| **Organizations** | `expa.aiesec.org/organizations` | GraphQL | `Type`, `Size`, `Entity`, `Status`, `Active Opportunities`, `First POP Sign Up Date`, `Premium Partner type` |
| **Committees** | `www.expa-v4.aiesec.org/committees` | GraphQL | `Office Type`, committee details, LCs, alignments |
| **Positions** | `www.expa-v4.aiesec.org/positions` | GraphQL | Member role assignments, `Start Date`, `End Date`, `Office`, `Department`, `Reports To` |
| **Member Leads & Events** | `expa.aiesec.org/member-leads`, `/events` | GraphQL | Lead pipelines, events, event applications |
| **Analytics (13 views)** | `expa.aiesec.org/analytics/*`, `www.expa-v4.aiesec.org/analytics/performance` | GraphQL + REST v2 | Overview, Performance, Graphical (`analyze.json`), People, E2E, Entity Standards, E2E Standards, Funnel, NPS, LPS, Position Analytics, Recruitment Funnel, Data Files |

---

## 3. Common IDs & Parameters

- **Product / Programme IDs:** `7` = GV (new), `8` = GTa, `9` = GTe *(legacy: `1` GV, `2` GT, `5` GE)*
- **Sample Office IDs:**
  - `1626` - AIESEC International (AI)
  - `1627` - Americas
  - `1629` - Europe
  - `1630` - APAC
  - `1632` - MEA
  - `1551` - Colombia (MC Colombia)
- **Analytics Query Params:** `access_token`, `start_date` (`YYYY-MM-DD`), `end_date` (`YYYY-MM-DD`), `performance_v3[office_id]`
- **Token Lifetime:** Access tokens expire after **~2 hours** (refreshable with `refresh_token` in OAuth 2.0 mode).

---

## 4. Official AIESEC IM Hub References

> **Staleness warning:** The IM Hub footer reflects 2026, but most developer guides inside `12. Dev guides` were last updated between **February and September 2024** (and the EXPA Permissions sheet is from **December 2023**). Verify fields against the live schema using `expa_schema` before relying on static snapshots.

- **AIESEC IM Hub:** https://www.hub.aiesec.org/im-hub
- **Developer Guides Folder (`12. Dev guides`):** https://drive.google.com/drive/folders/14ZH1P1pKBCrfN6r3HAlHX2e4twl-UT70?usp=drive_link (`aies.ec/developer-guides`)
  - **01. Creating a developer application & access token** *(Feb 2024)*: https://docs.google.com/presentation/d/11hqdefu18fO7j1dIwm9pgCgwnncGYIs8o9Ee26cDkUs/edit
    - Register an OAuth app at `https://auth.aiesec.org/developers/oauth_applications` (*Member facing* = full access, *Customer facing* = EP-level access; `https` redirect URI or `urn:ietf:wg:oauth:2.0:oob`). Approved by AIVP IM within ~14 days under `aies.ec/apigovernance` Section 2.8.
  - **02. Using the AIESEC GraphQL API** *(Apr 2024)*: https://docs.google.com/presentation/d/1p8khcLrM53LzsntjGic3Fv9B5ATjCn48o-BLfaEDYeQ/edit
  - **03. Using the AIESEC Analytics API** *(Apr 2024)*: https://docs.google.com/presentation/d/1yGKTPk-lsmYDOfdO_qxzxXF0ZxLH_H-YCb-d-3tCxKU/edit
  - **04. Authentication with AIESEC (OAuth 2.0)** *(Apr 2024)*: https://docs.google.com/presentation/d/15Gp1vapG4askZ8oYkcc1Bgk6Wf26id4NE8Oj2Y8Xs5E/edit
  - **05. Testing with the AIESEC Staging Environment** *(Jun 2024)*: https://docs.google.com/presentation/d/136ibryj8ZUY5dhGSp3scZ0uTDpZ5FESjaUmVXiusRSY/edit
- **Additional Content Subfolder** (`gis-api schema.gql` snapshot from Apr 2024, `sample-response.json`, `List of Office IDs`): https://drive.google.com/drive/folders/1EhfbYPLfokkmzpQonN0i1BhZqWI231cO
- **EXPA Guides Folder (`07. EXPA Guides`):** https://aies.ec/expa-guides
- **EXPA Permissions Sheet** *(Dec 2023 - potentially outdated)*: https://docs.google.com/spreadsheets/d/18q42IQArf2Rg2lvs6SlVxMe79EtrEIxO4oIX1KFG0ho/edit?usp=sharing
- **AIESEC Analytics Google Sheets Add-on Guide** *(Jun 2024)*: https://aies.ec/analytics-addon
- **EXPA Basics (Interactive Guide):** https://docs.google.com/presentation/d/e/2PACX-1vTXAxJKbRsQ813izMBmFAUQjHcW9NdHs-X7yNcE3Z4tisvznuK8wlY522F-Raxvh2HMC9pq3SR-3z90/pub?delayms=10000&loop=false&start=false
- **EXPA Support Hub:** `https://support.aiesec.org/` *(currently renders an empty page)*
