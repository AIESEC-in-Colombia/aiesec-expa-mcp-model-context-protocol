import { EventEmitter } from 'node:events';
import type { ChildProcess } from 'node:child_process';
import { describe, expect, it, vi } from 'vitest';
import {
  captureTokenWithBrowserPopup,
  fetchCookiesOverCdp,
  findSystemChromiumBrowser,
  getFreeLocalPort,
} from '../../src/auth/browser-auto-capture.js';
import { InteractivePopupTokenProvider } from '../../src/auth/popup-token-provider.js';

function createMockWebSocketCtor(
  behavior: (ws: EventEmitter & { send: ReturnType<typeof vi.fn>; close: ReturnType<typeof vi.fn> }) => void,
) {
  return class MockWebSocket extends EventEmitter {
    send = vi.fn();
    close = vi.fn();

    constructor() {
      super();
      queueMicrotask(() => behavior(this));
    }

    addEventListener(event: string, listener: (...args: unknown[]) => void) {
      this.on(event, listener);
    }
  } as unknown as typeof WebSocket;
}

function createMockChildProcess() {
  const proc = new EventEmitter() as EventEmitter & {
    killed: boolean;
    kill: ReturnType<typeof vi.fn>;
  };
  proc.killed = false;
  proc.kill = vi.fn(() => {
    proc.killed = true;
    return true;
  });
  return proc;
}

describe('browser-auto-capture & InteractivePopupTokenProvider autoCapture', () => {
  it('allocates a free local port and checks for system Chromium browser', async () => {
    const port = await getFreeLocalPort();
    expect(port).toBeGreaterThan(0);
    // Returns a string path or null depending on host environment
    const browser = findSystemChromiumBrowser();
    expect(browser === null || typeof browser === 'string').toBe(true);
  });

  it('uses autoCapture popup when provided and caches the captured token', async () => {
    const autoCapture = vi.fn(async ({ onValidate }: { onValidate?: (t: string) => Promise<boolean> }) => {
      if (onValidate) expect(await onValidate('auto-captured-token')).toBe(true);
      return 'auto-captured-token';
    });
    const tokenValidator = vi.fn(async () => true);

    const provider = new InteractivePopupTokenProvider({
      graphqlUrl: 'https://gis-api.aiesec.org/graphql',
      autoCapture,
      tokenValidator,
      validateCachedToken: false,
    });

    const token = await provider.getToken();
    expect(token).toBe('auto-captured-token');
    expect(autoCapture).toHaveBeenCalledTimes(1);
    expect(tokenValidator).toHaveBeenCalledWith('auto-captured-token');

    // Subsequent call uses cache
    expect(await provider.getToken()).toBe('auto-captured-token');
    expect(autoCapture).toHaveBeenCalledTimes(1);
  });

  describe('fetchCookiesOverCdp', () => {
    it('resolves cookies from a matching Network.getCookies response', async () => {
      const mockWsCtor = createMockWebSocketCtor((ws) => {
        ws.emit('open');
        ws.emit(
          'message',
          { data: JSON.stringify({ id: 1, result: { cookies: [{ name: 'expa-v4-aiesec_token', value: 'tok-123' }] } }) },
        );
      });

      const cookies = await fetchCookiesOverCdp('ws://127.0.0.1:9222/devtools/page/1', undefined, mockWsCtor);
      expect(cookies).toEqual([{ name: 'expa-v4-aiesec_token', value: 'tok-123' }]);
    });

    it('rejects when CDP returns malformed JSON', async () => {
      const mockWsCtor = createMockWebSocketCtor((ws) => {
        ws.emit('open');
        ws.emit('message', { data: '{invalid-json' });
      });

      await expect(
        fetchCookiesOverCdp('ws://127.0.0.1:9222/devtools/page/1', undefined, mockWsCtor),
      ).rejects.toThrow();
    });

    it('rejects on WebSocket error event', async () => {
      const mockWsCtor = createMockWebSocketCtor((ws) => {
        ws.emit('error');
      });

      await expect(
        fetchCookiesOverCdp('ws://127.0.0.1:9222/devtools/page/1', undefined, mockWsCtor),
      ).rejects.toThrow('CDP WebSocket connection error');
    });
  });

  describe('captureTokenWithBrowserPopup', () => {
    it('throws immediately when browserPath is empty', async () => {
      await expect(captureTokenWithBrowserPopup({ browserPath: '' })).rejects.toThrow(
        'No system Chrome/Edge/Brave/Chromium browser found for auto-capture popup.',
      );
    });

    it('captures, normalizes, validates the cookie token and kills the browser process', async () => {
      const mockProc = createMockChildProcess();
      const spawnFn = vi.fn(() => mockProc as unknown as ChildProcess);
      const fetchFn = vi.fn(async () => ({
        ok: true,
        json: async () => [{ type: 'page', webSocketDebuggerUrl: 'ws://127.0.0.1:9222/devtools/page/1' }],
      })) as unknown as typeof fetch;
      const fetchCookiesFn = vi.fn(async () => [
        { name: 'other', value: 'ignored' },
        { name: 'expa-v4-aiesec_token', value: 'Bearer my-secret-token' },
      ]);
      const onValidate = vi.fn(async () => true);

      const token = await captureTokenWithBrowserPopup({
        browserPath: '/fake/chrome',
        timeoutMs: 200,
        pollIntervalMs: 5,
        spawnFn,
        fetchFn,
        fetchCookiesFn,
        onValidate,
      });

      expect(token).toBe('my-secret-token');
      expect(spawnFn).toHaveBeenCalledTimes(1);
      expect(onValidate).toHaveBeenCalledWith('my-secret-token');
      expect(mockProc.kill).toHaveBeenCalledTimes(1);
    });

    it('throws when the browser window is closed before login completes', async () => {
      const mockProc = createMockChildProcess();
      const spawnFn = vi.fn(() => {
        queueMicrotask(() => mockProc.emit('exit'));
        return mockProc as unknown as ChildProcess;
      });

      await expect(
        captureTokenWithBrowserPopup({
          browserPath: '/fake/chrome',
          timeoutMs: 200,
          pollIntervalMs: 5,
          spawnFn,
        }),
      ).rejects.toThrow('EXPA login window was closed before login completed.');
    });

    it('throws on timeout when no token cookie appears', async () => {
      const mockProc = createMockChildProcess();
      const spawnFn = vi.fn(() => mockProc as unknown as ChildProcess);
      const fetchFn = vi.fn(async () => ({
        ok: true,
        json: async () => [],
      })) as unknown as typeof fetch;

      await expect(
        captureTokenWithBrowserPopup({
          browserPath: '/fake/chrome',
          timeoutMs: 30,
          pollIntervalMs: 10,
          spawnFn,
          fetchFn,
        }),
      ).rejects.toThrow('Timed out waiting for EXPA login in popup window.');
      expect(mockProc.kill).toHaveBeenCalledTimes(1);
    });
  });
});
