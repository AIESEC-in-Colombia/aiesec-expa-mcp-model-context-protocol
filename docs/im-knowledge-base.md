# AIESEC IM & Developer Knowledge Base Directory

A curated directory of official URLs, tools, portals, developer guides, and API resources found across **AIESEC IM Hub** (`hub.aiesec.org/im-hub`) and **EXPA** (`expa.aiesec.org` / `www.expa-v4.aiesec.org`).

> **Currency note:** Many guides in Google Drive were last updated in **2023–2024** while the IM Hub footer reads **2026**. Treat static schema snapshots and permission sheets as reference starting points, and verify live GraphQL fields with the `expa_schema` tool.

---

## 1. Core AIESEC Platforms (Production vs Staging)

| Platform | Production URL | Staging URL |
| :--- | :--- | :--- |
| **EXPA (v3)** | https://expa.aiesec.org | https://expa-staging.aiesec.org |
| **EXPA (v4 - Next.js)** | https://www.expa-v4.aiesec.org | - |
| **Youth Opportunities Portal (YOP)** | https://aiesec.org | https://staging.aiesec.org |
| **Partners Portal (POP)** | https://partners.aiesec.org | https://pop-staging.aiesec.org |
| **Auth / SSO Server** | https://auth.aiesec.org | https://auth-staging.aiesec.org |
| **GIS GraphQL API** | https://gis-api.aiesec.org/graphql | https://staging-jruby.aiesec.org/graphql |
| **Analytics REST API v2** | https://analytics.api.aiesec.org/v2/applications/analyze.json | - |
| **EXPA Latest Updates CDN** | https://cdn-expa.aiesec.org/expa-latest-updates.json | - |

*(To request staging access: create an account on `https://staging.aiesec.org` and email `vpis@ai.aiesec.org`.)*

---

## 2. Developer & OAuth Links (Inside EXPA & Auth)

| Resource | URL | Notes |
| :--- | :--- | :--- |
| **OAuth Application Registration** | https://auth.aiesec.org/developers/oauth_applications | Register *Member facing* (full access) or *Customer facing* (EP-level) apps; `https://` redirect URI or `urn:ietf:wg:oauth:2.0:oob`. Approved by AIVP IM (~14 days). |
| **API Governance Policy** | https://aies.ec/apigovernance | Section 2.8 governs developer apps and access tokens |
| **OAuth Authorize Endpoint** | https://auth.aiesec.org/oauth/authorize | `response_type=code`, `client_id`, `redirect_uri` |
| **OAuth Token Endpoint** | https://auth.aiesec.org/oauth/token | `authorization_code` & `refresh_token` grants (~2h access token TTL) |
| **EXPA Dashboard** | https://expa.aiesec.org/ | Links to Help center, Report a bug, AIESEC docs, and *For Developers* |
| **EXPA Analytics Overview** | https://expa.aiesec.org/analytics | Directory of all 12 analytics sub-modules |
| **EXPA v4 Performance Analytics** | https://www.expa-v4.aiesec.org/analytics/performance | Modern v4 Performance view |
| **EXPA Release Notes JSON** | https://cdn-expa.aiesec.org/expa-latest-updates.json | Public JSON feed of latest EXPA updates |

---

## 3. AIESEC IM Hub & Official Developer Guides

- **AIESEC IM Hub:** https://www.hub.aiesec.org/im-hub
- **EXPA Resource Center & Global Data Files:** [docs/resource-center.md](resource-center.md) *(monthly CSV archive 2021–2026)*
- **AIESEC Functional Hub:** https://www.hub.aiesec.org/functional-hub
- **AIESEC Developer Guides (`12. Dev guides` / `aies.ec/developer-guides`):** https://drive.google.com/drive/folders/14ZH1P1pKBCrfN6r3HAlHX2e4twl-UT70?usp=drive_link

| Guide / File | Last Updated | URL |
| :--- | :--- | :--- |
| **01. Creating a developer application & access token** | Feb 2024 *(Drive Sep 2024)* | https://docs.google.com/presentation/d/11hqdefu18fO7j1dIwm9pgCgwnncGYIs8o9Ee26cDkUs/edit |
| **02. Using the AIESEC GraphQL API** | Apr 2024 | https://docs.google.com/presentation/d/1p8khcLrM53LzsntjGic3Fv9B5ATjCn48o-BLfaEDYeQ/edit |
| **03. Using the AIESEC Analytics API** | Apr 2024 | https://docs.google.com/presentation/d/1yGKTPk-lsmYDOfdO_qxzxXF0ZxLH_H-YCb-d-3tCxKU/edit |
| **04. Authentication with AIESEC (OAuth 2.0)** | Apr 2024 *(Drive May 2024)* | https://docs.google.com/presentation/d/15Gp1vapG4askZ8oYkcc1Bgk6Wf26id4NE8Oj2Y8Xs5E/edit |
| **05. Testing with the AIESEC Staging Environment** | Jun 2024 | https://docs.google.com/presentation/d/136ibryj8ZUY5dhGSp3scZ0uTDpZ5FESjaUmVXiusRSY/edit |
| **Additional Content Folder** (`gis-api schema.gql`, `sample-response.json`, `List of Office IDs`) | Apr 2024 | https://drive.google.com/drive/folders/1EhfbYPLfokkmzpQonN0i1BhZqWI231cO |

---

## 4. Operational Guides & Add-ons

| Resource | Status / Date | URL |
| :--- | :--- | :--- |
| **All EXPA Guides (`07. EXPA Guides`)** | Active | https://aies.ec/expa-guides |
| **Interactive EXPA Basics Guide** | Active | https://docs.google.com/presentation/d/e/2PACX-1vTXAxJKbRsQ813izMBmFAUQjHcW9NdHs-X7yNcE3Z4tisvznuK8wlY522F-Raxvh2HMC9pq3SR-3z90/pub?delayms=10000&loop=false&start=false |
| **EXPA Video Playlist (YouTube)** | 30+ videos | https://www.youtube.com/playlist?list=PLgyDCWT7P_mpl_wKQVgkpZbT4uEi-AljN |
| **AIESEC Analytics Google Sheets Add-on** | Marketplace | https://workspace.google.com/marketplace/app/aiesec_analytics/255610961297 |
| **Analytics Add-on Setup Guide** | Jun 2024 | https://aies.ec/analytics-addon |
| **EXPA Permissions Sheet** | Dec 2023 *(may be outdated)* | https://docs.google.com/spreadsheets/d/18q42IQArf2Rg2lvs6SlVxMe79EtrEIxO4oIX1KFG0ho/edit?usp=sharing |
| **About EXPA Statuses** | Reference doc | https://docs.google.com/document/d/1z4sctE2XZj8Y94YIOaRbbdphWcw8vG6dlOprL1xMaC8/edit?usp=drive_link |
| **UTM Campaigns Guide** | Reference deck | https://docs.google.com/presentation/d/1f7ZGrGE9mbc85fAi5Fq2C2E6VFH_UMJxLwp5Ui2AKtQ/edit?usp=sharing |
| **Custom Transactional Emails** | Drive folder | https://drive.google.com/drive/folders/1IHBgXB-rBHfaz1MI310SOSx1Mhd7xZWd?usp=drive_link |
| **How to Create an AIESEC.net Email** | Support article | https://support.aiesec.org/hc/en-us/articles/7868775080340-How-to-create-an-AIESEC-net-email |
| **EXPA Support Hub** | Currently blank page | https://support.aiesec.org/ |

---

## 5. Key EXPA App Routes (Quick Reference)

- **People:** `https://www.expa-v4.aiesec.org/people`
- **Applications:** `https://www.expa-v4.aiesec.org/applications`
- **Opportunities:** `https://www.expa-v4.aiesec.org/opportunities`
- **Organizations & Sales:** `https://expa.aiesec.org/organizations`, `https://expa.aiesec.org/organizations/sales`
- **Committees:** `https://www.expa-v4.aiesec.org/committees` (`expa.aiesec.org/committees/<id>`)
- **Positions:** `https://www.expa-v4.aiesec.org/positions`
- **Member Leads:** `https://expa.aiesec.org/member-leads`
- **Events:** `https://www.expa-v4.aiesec.org/events`, `https://www.expa-v4.aiesec.org/event-applications`
- **Resource Center:** `https://expa.aiesec.org/resource-center`
