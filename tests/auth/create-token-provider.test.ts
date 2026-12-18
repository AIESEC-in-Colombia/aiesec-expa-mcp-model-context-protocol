import { describe, expect, it } from 'vitest';
import { createTokenProvider } from '../../src/auth/create-token-provider.js';
import { loadConfig } from '../../src/config.js';

describe('createTokenProvider & loadConfig', () => {
  it('selects static token in auto mode when EXPA_TOKEN is set', () => {
    const cfg = loadConfig({ EXPA_TOKEN: 'abc' });
    const provider = createTokenProvider(cfg);
    expect(provider.getMode()).toBe('static');
  });

  it('selects login provider in auto mode when EXPA_EMAIL and EXPA_PASSWORD are set', () => {
    const cfg = loadConfig({ EXPA_EMAIL: 'a@b.org', EXPA_PASSWORD: 'pw' });
    const provider = createTokenProvider(cfg);
    expect(provider.getMode()).toBe('login');
  });

  it('throws when no credentials are configured', () => {
    const cfg = loadConfig({});
    expect(() => createTokenProvider(cfg)).toThrow(/No EXPA credentials configured/);
  });

  it('parses CLI flags', () => {
    const cfg = loadConfig({}, ['--transport', 'http', '--port', '4000', '--read-only', '--allow-mutations']);
    expect(cfg.transport).toBe('http');
    expect(cfg.httpPort).toBe(4000);
    expect(cfg.readOnly).toBe(true);
    expect(cfg.allowMutations).toBe(true);
  });
});
