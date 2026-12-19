---
name: aiesec-expa
description: Safe usage patterns and domain conventions for the AIESEC EXPA Model Context Protocol server (GIS GraphQL & Analytics v2 APIs).
---

# AIESEC EXPA Model Context Protocol Guide

## Lean 5-Tool Surface
- `expa_me` — Current authenticated user profile, home LC/MC, and active positions.
- `expa_schema` — Introspect the live `gis-api.aiesec.org/graphql` schema (omit `type_name` for root Query/Mutation fields, or pass a type like `PeopleFilter`, `ApplicationFilter`, `Opportunity`, `Organisation`, `Position`, `Event`).
- `expa_query` — Execute any read-only GraphQL query (covers People, Applications, Opportunities, Organizations, Committees, Positions, Member Leads, Events, and v4 Analytics). Rejects mutations/subscriptions.
- `expa_analytics` — Query `analytics.api.aiesec.org/v2/applications/analyze.json` for office/date-range stage counts (Sign up, Applications, Accepted by Host, Approvals, Realizations, Remote Realizations, Finished, Completed).
- `expa_mutate` — Execute a GraphQL mutation (requires `EXPA_ALLOW_MUTATIONS=true`; hidden when `EXPA_READ_ONLY=true`).

## Verified EXPA Modules (v3 & v4)
- **People** (`/people`) — 23 filter options (`Signed Up On`, `Committee`, `Status`, `Lead Alignment`, `Campaign Tag`, etc.)
- **Applications** (`/applications`) — 34 filter options (`Date EP Applied`, `Date Marked Approved`, `Date Marked Realized`, `Opportunity Committee`, `EP's Committee`, `Product`, `SDG`, etc.)
- **Opportunities** (`/opportunities`) — 25 filter options (`Committee`, `Status`, `Product`, `Application Close Date`, `Organisations`, `Work Field`, etc.)
- **Organizations** (`/organizations`, `/organizations/sales`)
- **Committees & Positions** (`/committees`, `/positions`)
- **Member Leads & Events** (`/member-leads`, `/events`, `/event-applications`)
- **Analytics** (13 views across `expa.aiesec.org/analytics/*` and `expa-v4.aiesec.org/analytics/performance`)

## Key Domain Conventions
- **Member Committee (MC) Colombia ID:** `1551`
- **Programme IDs:** `7` = Global Volunteer (GV), `8` = Global Talent (GTa), `9` = Global Teacher (GTe)
- **Pagination:** Keep `per_page <= 100` (recommended `25` or `50`). Check `paging.total_pages` before iterating.
- **Schema First:** Always call `expa_schema` before writing a custom `expa_query` or `expa_mutate`.
- **Write Safety:** Always confirm with the user before mutating live EXPA records.
