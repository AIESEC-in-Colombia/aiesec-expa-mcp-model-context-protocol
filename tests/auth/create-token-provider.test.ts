import { describe, expect, it } from 'vitest';
import { createTokenProvider } from '../../src/auth/create-token-provider.js';
import { loadConfig } from '../../src/config.js';

describe('createTokenProvider & loadConfig', () => {
  it('selects static token in auto mode when EXPA_TOKEN is set', () => {
    const cfg = loadConfig({ EXPA_TOKEN: 'abc' });
    const provider = createTokenProvider(cfg);
    expect(provider.getMode()).toBe('static');
  });

  it('selects oauth provider in auto mode when EXPA_OAUTH_CLIENT_ID is set', () => {
    const cfg = loadConfig({ EXPA_OAUTH_CLIENT_ID: 'client-123' });
    const provider = createTokenProvider(cfg);
    expect(provider.getMode()).toBe('oauth');
  });

  it('selects remote provider in auto mode when EXPA_TOKEN_ENDPOINT is set', () => {
    const cfg = loadConfig({ EXPA_TOKEN_ENDPOINT: 'https://example.com/token' });
    const provider = createTokenProvider(cfg);
    expect(provider.getMode()).toBe('remote');
  });

  it('falls back to interactive popup in auto mode when no env credentials are set', () => {
    const cfg = loadConfig({});
    const provider = createTokenProvider(cfg);
    expect(provider.getMode()).toBe('popup');
  });

  it('parses CLI flags', () => {
    const cfg = loadConfig({}, ['--transport', 'http', '--port', '4000', '--read-only', '--allow-mutations']);
    expect(cfg.transport).toBe('http');
    expect(cfg.httpPort).toBe(4000);
    expect(cfg.readOnly).toBe(true);
    expect(cfg.allowMutations).toBe(true);
  });
});
