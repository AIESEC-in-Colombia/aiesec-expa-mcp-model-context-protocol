# AIESEC EXPA Antigravity Plugin

This plugin bundles the `aiesec-expa` Model Context Protocol server and the `aiesec-expa` skill for Antigravity.

## Authentication

- **Zero-config Interactive Browser Popup (`EXPA_AUTH_MODE=auto`):** Opens your browser to connect your EXPA session (via Google / Email / OTP) and caches the validated token locally (`~/.aiesec-expa-mcp/token.json`, mode `0600`).
- **Static Token (`EXPA_TOKEN`):** Paste your `expa-v4-aiesec_token` cookie directly.
- **OAuth 2.0 PKCE (`EXPA_AUTH_MODE=oauth`):** Set `EXPA_OAUTH_CLIENT_ID` for standard OAuth 2.0 Authorization Code + PKCE.

By default, `EXPA_ALLOW_MUTATIONS` is `"false"` (read-only safe mode).
