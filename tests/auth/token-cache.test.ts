import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  clearTokenCache,
  createDefaultTokenValidator,
  readTokenCache,
  writeTokenCache,
} from '../../src/auth/token-cache.js';

describe('token-cache', () => {
  it('writes, reads, and clears token cache', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'expa-cache-'));
    const cachePath = path.join(dir, 'token.json');

    expect(readTokenCache(cachePath, 1000)).toBeNull();
    writeTokenCache(cachePath, { token: 'Bearer abc', expiresAt: 5000 });
    expect(readTokenCache(cachePath, 1000)?.token).toBe('abc');
    expect(readTokenCache(cachePath, 6000)).toBeNull();

    clearTokenCache(cachePath);
    expect(fs.existsSync(cachePath)).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('validates tokens via GraphQL currentPerson', async () => {
    const okValidator = createDefaultTokenValidator(
      'https://gis-api.aiesec.org/graphql',
      vi.fn(async () => new Response(JSON.stringify({ data: { currentPerson: { id: '1' } } }), { status: 200 })) as unknown as typeof fetch,
    );
    expect(await okValidator('tok')).toBe(true);

    const badStatusValidator = createDefaultTokenValidator(
      'https://gis-api.aiesec.org/graphql',
      vi.fn(async () => new Response('Unauthorized', { status: 401 })) as unknown as typeof fetch,
    );
    expect(await badStatusValidator('tok')).toBe(false);

    const networkErrValidator = createDefaultTokenValidator(
      'https://gis-api.aiesec.org/graphql',
      vi.fn(async () => {
        throw new Error('network');
      }) as unknown as typeof fetch,
    );
    expect(await networkErrValidator('tok')).toBe(false);
  });
});
