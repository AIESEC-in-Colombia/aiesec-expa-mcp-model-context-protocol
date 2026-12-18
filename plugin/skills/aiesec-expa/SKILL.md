---
name: aiesec-expa
description: Safe usage patterns and domain conventions for the AIESEC EXPA Model Context Protocol server (GIS GraphQL & Analytics APIs).
---

# AIESEC EXPA Model Context Protocol Guide

## Key Domain Conventions
- **Member Committee (MC) Colombia ID:** `1551`
- **Programme IDs:**
  - `7`: Global Volunteer (GV)
  - `8`: Global Talent (GTa)
  - `9`: Global Teacher (GTe)
- **Pagination:** Always keep `per_page <= 100` (recommended `25` or `50`). Check `paging.total_pages` before iterating.
- **Schema Discovery:** Before writing a custom `expa_graphql_query` or `expa_graphql_mutation`, call `expa_introspect_schema` (either with no arguments for root fields, or with `type_name` such as `"Person"` or `"ApplicationFilter"`).

## Safety & Write Operations
- Write tools (`expa_update_person`, `expa_add_person_note`, `expa_update_application_status`, `expa_graphql_mutation`) are disabled by default unless `EXPA_ALLOW_MUTATIONS=true`.
- `expa_update_application_status` requires explicit `confirm: true`.
- Always confirm with the user before mutating live EXPA records.
