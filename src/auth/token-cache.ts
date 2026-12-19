import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { normalizeToken } from './token-provider.js';

export interface CachedTokenEntry {
  token: string;
  refreshToken?: string;
  expiresAt: number;
}

export type BrowserOpener = (url: string) => Promise<void> | void;
export type TokenValidator = (token: string) => Promise<boolean>;

export function readTokenCache(cachePath: string | undefined, nowMs: number): CachedTokenEntry | null {
  if (!cachePath || !fs.existsSync(cachePath)) return null;
  try {
    const raw = fs.readFileSync(cachePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CachedTokenEntry>;
    if (
      typeof parsed.token === 'string' &&
      parsed.token.trim() &&
      typeof parsed.expiresAt === 'number' &&
      nowMs < parsed.expiresAt
    ) {
      return {
        token: normalizeToken(parsed.token),
        refreshToken: typeof parsed.refreshToken === 'string' ? parsed.refreshToken : undefined,
        expiresAt: parsed.expiresAt,
      };
    }
  } catch {
    // Ignore corrupt cache file
  }
  return null;
}

export function writeTokenCache(cachePath: string | undefined, entry: CachedTokenEntry): void {
  if (!cachePath) return;
  try {
    const dir = path.dirname(cachePath);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(cachePath, JSON.stringify(entry), { mode: 0o600 });
  } catch {
    // Ignore file cache write errors
  }
}

export function clearTokenCache(cachePath: string | undefined): void {
  if (!cachePath) return;
  try {
    if (fs.existsSync(cachePath)) {
      fs.unlinkSync(cachePath);
    }
  } catch {
    // Ignore cache cleanup errors
  }
}

export function defaultOpenSystemBrowser(url: string): void {
  try {
    if (process.platform === 'win32') {
      const cmdPath = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'cmd.exe');
      const child = spawn(cmdPath, ['/c', 'start', '', url], { detached: true, stdio: 'ignore' });
      child.unref();
      return;
    }
    if (process.platform === 'darwin') {
      const child = spawn('/usr/bin/open', [url], { detached: true, stdio: 'ignore' });
      child.unref();
      return;
    }
    const child = spawn('/usr/bin/xdg-open', [url], { detached: true, stdio: 'ignore' });
    child.unref();
  } catch {
    // If browser launch fails, URL is still logged to stderr
  }
}

export function createDefaultTokenValidator(graphqlUrl: string, fetchFn: typeof fetch = fetch): TokenValidator {
  return async (token: string): Promise<boolean> => {
    try {
      const res = await fetchFn(graphqlUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token,
        },
        body: JSON.stringify({
          query: 'query CurrentPersonCheck { currentPerson { id } }',
        }),
      });
      if (!res.ok) return false;
      const body = (await res.json()) as {
        data?: { currentPerson?: { id?: string | number } };
        errors?: unknown[];
      };
      return Boolean(body.data?.currentPerson?.id) && !body.errors?.length;
    } catch {
      return false;
    }
  };
}
