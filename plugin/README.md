# AIESEC EXPA Antigravity Plugin

This plugin bundles the `aiesec-expa` Model Context Protocol server and the `aiesec-expa` skill for Antigravity.

## Configuration

Set either:
- `EXPA_TOKEN` (your `expa-v4-aiesec_token` cookie / Bearer token), **or**
- `EXPA_EMAIL` + `EXPA_PASSWORD` (automated Playwright login adapter).

By default, `EXPA_ALLOW_MUTATIONS` is `"false"` (read-only safe mode).
