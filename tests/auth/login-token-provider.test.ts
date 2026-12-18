import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { LoginTokenProvider } from '../../src/auth/login-token-provider.js';

describe('LoginTokenProvider', () => {
  it('caches token, deduplicates concurrent logins, and refreshes on forceRefresh', async () => {
    let clock = 1_000_000;
    let loginCount = 0;
    const loginExecutor = vi.fn(async () => {
      loginCount++;
      await new Promise((r) => setTimeout(r, 10));
      return `token-${loginCount}`;
    });
    const tokenValidator = vi.fn(async () => true);

    const provider = new LoginTokenProvider({
      email: 'user@aiesec.org',
      password: 'secret',
      graphqlUrl: 'https://gis-api.aiesec.org/graphql',
      ttlMs: 60_000,
      validationGraceMs: 10_000,
      loginExecutor,
      tokenValidator,
      now: () => clock,
    });

    expect(provider.getMode()).toBe('login');
    expect(provider.canRefresh()).toBe(true);

    // Concurrent calls should trigger only 1 login
    const [t1, t2] = await Promise.all([provider.getToken(), provider.getToken()]);
    expect(t1).toBe('token-1');
    expect(t2).toBe('token-1');
    expect(loginExecutor).toHaveBeenCalledTimes(1);

    // Within grace window: no validator call
    expect(await provider.getToken()).toBe('token-1');
    expect(tokenValidator).not.toHaveBeenCalled();

    // Past grace window but within TTL: validator called
    clock += 15_000;
    expect(await provider.getToken()).toBe('token-1');
    expect(tokenValidator).toHaveBeenCalledTimes(1);

    // Force refresh triggers new login
    expect(await provider.getToken({ forceRefresh: true })).toBe('token-2');
    expect(loginExecutor).toHaveBeenCalledTimes(2);
  });

  it('persists and loads token from cachePath', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'expa-mcp-test-'));
    const cachePath = path.join(tmpDir, 'token.json');

    const p1 = new LoginTokenProvider({
      email: 'user@aiesec.org',
      password: 'secret',
      graphqlUrl: 'https://gis-api.aiesec.org/graphql',
      cachePath,
      validateCachedToken: false,
      loginExecutor: async () => 'persisted-token',
    });
    expect(await p1.getToken()).toBe('persisted-token');

    const p2 = new LoginTokenProvider({
      email: 'user@aiesec.org',
      password: 'secret',
      graphqlUrl: 'https://gis-api.aiesec.org/graphql',
      cachePath,
      validateCachedToken: false,
      loginExecutor: async () => 'should-not-run',
    });
    expect(await p2.getToken()).toBe('persisted-token');

    p2.invalidate();
    expect(fs.existsSync(cachePath)).toBe(false);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
