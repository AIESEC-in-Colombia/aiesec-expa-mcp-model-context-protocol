import { describe, expect, it, vi } from 'vitest';
import { findSystemChromiumBrowser, getFreeLocalPort } from '../../src/auth/browser-auto-capture.js';
import { InteractivePopupTokenProvider } from '../../src/auth/popup-token-provider.js';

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
});
