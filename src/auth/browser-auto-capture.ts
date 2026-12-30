import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { normalizeToken } from './token-provider.js';

export interface CdpTarget {
  webSocketDebuggerUrl?: string;
  url?: string;
  type?: string;
}

export interface CdpCookie {
  name: string;
  value: string;
  domain?: string;
}

export interface AutoCaptureOptions {
  targetUrl?: string;
  cookieName?: string;
  timeoutMs?: number;
  pollIntervalMs?: number;
  browserPath?: string;
  onValidate?: (token: string) => Promise<boolean>;
  spawnFn?: typeof spawn;
  fetchFn?: typeof fetch;
  fetchCookiesFn?: typeof fetchCookiesOverCdp;
  webSocketCtor?: typeof WebSocket;
}

const DEFAULT_TARGET_URL = 'https://expa.aiesec.org';
const DEFAULT_COOKIE_NAME = 'expa-v4-aiesec_token';

/**
 * Locates an already-installed Chromium-based browser (Chrome, Edge, Brave, Chromium)
 * without requiring Playwright or downloading any browser binaries.
 */
export function findSystemChromiumBrowser(): string | null {
  const candidates: string[] = [];

  if (process.platform === 'win32') {
    const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
    const programFilesX86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const localAppData = process.env.LOCALAPPDATA || '';
    candidates.push(
      path.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(programFilesX86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(programFiles, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
    );
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/microsoft-edge',
      '/usr/bin/brave-browser',
    );
  }

  return candidates.find((p) => p && fs.existsSync(p)) ?? null;
}

export async function getFreeLocalPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

export async function fetchCookiesOverCdp(
  wsUrl: string,
  urls: string[] = ['https://expa.aiesec.org', 'https://www.expa-v4.aiesec.org'],
  webSocketCtor: typeof WebSocket = WebSocket,
): Promise<CdpCookie[]> {
  return new Promise((resolve, reject) => {
    const ws = new webSocketCtor(wsUrl);
    const timer = setTimeout(() => {
      ws.close();
      reject(new Error('CDP Network.getCookies timed out'));
    }, 3000);

    ws.addEventListener('open', () => {
      ws.send(JSON.stringify({ id: 1, method: 'Network.getCookies', params: { urls } }));
    });

    ws.addEventListener('message', (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          id?: number;
          result?: { cookies?: CdpCookie[] };
        };
        if (msg.id === 1) {
          clearTimeout(timer);
          ws.close();
          resolve(msg.result?.cookies ?? []);
        }
      } catch (err) {
        clearTimeout(timer);
        ws.close();
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });

    ws.addEventListener('error', () => {
      clearTimeout(timer);
      ws.close();
      reject(new Error('CDP WebSocket connection error'));
    });
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanupBrowser(proc: ChildProcess | null, tmpDir: string): void {
  if (proc && !proc.killed) {
    try {
      proc.kill();
    } catch {
      // Ignore kill errors
    }
  }
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // Browser may still be releasing profile lock briefly
  }
}

/**
 * Opens a visible system Chrome/Edge popup straight to EXPA login.
 * As soon as the user completes login and `expa-v4-aiesec_token` is set,
 * captures the cookie automatically via CDP (zero Playwright, zero copy-paste),
 * validates it, and closes the popup window.
 */
export async function captureTokenWithBrowserPopup(options: AutoCaptureOptions = {}): Promise<string> {
  const browserPath = options.browserPath ?? findSystemChromiumBrowser();
  if (!browserPath) {
    throw new Error('No system Chrome/Edge/Brave/Chromium browser found for auto-capture popup.');
  }

  const targetUrl = options.targetUrl ?? DEFAULT_TARGET_URL;
  const cookieName = options.cookieName ?? DEFAULT_COOKIE_NAME;
  const timeoutMs = options.timeoutMs ?? 5 * 60 * 1000;
  const pollIntervalMs = options.pollIntervalMs ?? 1200;
  const spawnFn = options.spawnFn ?? spawn;
  const fetchFn = options.fetchFn ?? fetch;
  const fetchCookiesFn = options.fetchCookiesFn ?? fetchCookiesOverCdp;

  const port = await getFreeLocalPort();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aiesec-expa-login-'));

  let proc: ChildProcess | null = null;
  let closed = false;

  try {
    proc = spawnFn(
      browserPath,
      [
        `--app=${targetUrl}`,
        '--window-size=480,720',
        `--user-data-dir=${tmpDir}`,
        `--remote-debugging-port=${port}`,
        '--no-first-run',
        '--no-default-browser-check',
      ],
      { stdio: 'ignore' },
    );

    proc.on('exit', () => {
      closed = true;
    });

    console.error('[aiesec-expa-mcp] Opening EXPA login window. Sign in and it will close automatically.');

    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (closed) {
        throw new Error('EXPA login window was closed before login completed.');
      }

      try {
        const res = await fetchFn(`http://127.0.0.1:${port}/json/list`);
        if (res.ok) {
          const targets = (await res.json()) as CdpTarget[];
          const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
          if (pageTarget?.webSocketDebuggerUrl) {
            const cookies = await fetchCookiesFn(
              pageTarget.webSocketDebuggerUrl,
              undefined,
              options.webSocketCtor,
            );
            const match = cookies.find((c) => c.name === cookieName && c.value);
            if (match?.value) {
              const token = normalizeToken(match.value);
              if (!options.onValidate || (await options.onValidate(token))) {
                return token;
              }
            }
          }
        }
      } catch {
        // Browser CDP port not ready yet or transiently busy
      }

      await sleep(pollIntervalMs);
    }

    throw new Error('Timed out waiting for EXPA login in popup window.');
  } finally {
    cleanupBrowser(proc, tmpDir);
  }
}
