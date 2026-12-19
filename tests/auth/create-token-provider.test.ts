import { describe, expect, it } from 'vitest';
import { createTokenProvider } from '../../src/auth/create-token-provider.js';
import { loadConfig, stripTrailingSlashes } from '../../src/config.js';

describe('createTokenProvider & loadConfig', () => {
  it('selects static token in auto mode when EXPA_TOKEN is set', () => {
    const cfg = loadConfig({ EXPA_TOKEN: 'abc' });
    expect(createTokenProvider(cfg).getMode()).toBe('static');
  });

  it('selects oauth provider in auto mode when EXPA_OAUTH_CLIENT_ID is set', () => {
    const cfg = loadConfig({ EXPA_OAUTH_CLIENT_ID: 'client-123' });
    expect(createTokenProvider(cfg).getMode()).toBe('oauth');
  });

  it('selects remote provider in auto mode when EXPA_TOKEN_ENDPOINT is set', () => {
    const cfg = loadConfig({ EXPA_TOKEN_ENDPOINT: 'https://example.com/token' });
    expect(createTokenProvider(cfg).getMode()).toBe('remote');
  });

  it('falls back to interactive popup in auto mode when no env credentials are set', () => {
    const cfg = loadConfig({});
    expect(createTokenProvider(cfg).getMode()).toBe('popup');
  });

  it('handles explicit auth modes and throws when required fields are missing', () => {
    expect(() => createTokenProvider(loadConfig({ EXPA_AUTH_MODE: 'token' }))).toThrow(/EXPA_TOKEN/);
    expect(createTokenProvider(loadConfig({ EXPA_AUTH_MODE: 'token', EXPA_TOKEN: 't' })).getMode()).toBe('static');

    expect(() => createTokenProvider(loadConfig({ EXPA_AUTH_MODE: 'oauth' }))).toThrow(/EXPA_OAUTH_CLIENT_ID/);
    expect(
      createTokenProvider(loadConfig({ EXPA_AUTH_MODE: 'oauth', EXPA_OAUTH_CLIENT_ID: 'c' })).getMode(),
    ).toBe('oauth');

    expect(() => createTokenProvider(loadConfig({ EXPA_AUTH_MODE: 'remote' }))).toThrow(/EXPA_TOKEN_ENDPOINT/);
    expect(
      createTokenProvider(loadConfig({ EXPA_AUTH_MODE: 'remote', EXPA_TOKEN_ENDPOINT: 'https://x.test' })).getMode(),
    ).toBe('remote');

    expect(createTokenProvider(loadConfig({ EXPA_AUTH_MODE: 'popup' })).getMode()).toBe('popup');
  });

  it('parses CLI flags, env booleans, ports, and strips trailing slashes', () => {
    const cfg = loadConfig(
      {
        EXPA_READ_ONLY: 'false',
        EXPA_ALLOW_MUTATIONS: 'invalid',
        EXPA_VALIDATE_CACHED_TOKEN: '0',
        EXPA_TOKEN_TTL_MS: '60000',
        EXPA_TOKEN_CACHE_PATH: '',
        EXPA_ANALYTICS_URL: 'https://analytics.api.aiesec.org/v2///',
        MCP_HTTP_PORT: 'not-a-number',
      },
      ['--transport', 'http', '--host', '0.0.0.0', '--port', '4000', '--read-only', '--allow-mutations'],
    );
    expect(cfg.transport).toBe('http');
    expect(cfg.httpHost).toBe('0.0.0.0');
    expect(cfg.httpPort).toBe(4000);
    expect(cfg.readOnly).toBe(true);
    expect(cfg.allowMutations).toBe(true);
    expect(cfg.validateCachedToken).toBe(false);
    expect(cfg.tokenTtlMs).toBe(60000);
    expect(cfg.tokenCachePath).toBeUndefined();
    expect(cfg.analyticsUrl).toBe('https://analytics.api.aiesec.org/v2');
    expect(stripTrailingSlashes('https://example.com///')).toBe('https://example.com');
  });
});
