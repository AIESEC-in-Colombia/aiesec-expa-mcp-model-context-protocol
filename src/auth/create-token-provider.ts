import type { ExpaMcpConfig } from '../config.js';
import { LoginTokenProvider } from './login-token-provider.js';
import { StaticTokenProvider } from './static-token-provider.js';
import type { TokenProvider } from './token-provider.js';

export function createTokenProvider(config: ExpaMcpConfig): TokenProvider {
  if (config.authMode === 'token') {
    if (!config.token) {
      throw new Error('EXPA_AUTH_MODE=token requires EXPA_TOKEN (or EXPA_ACCESS_TOKEN) to be set.');
    }
    return new StaticTokenProvider(config.token);
  }

  if (config.authMode === 'login') {
    if (!config.email || !config.password) {
      throw new Error('EXPA_AUTH_MODE=login requires EXPA_EMAIL and EXPA_PASSWORD to be set.');
    }
    return new LoginTokenProvider({
      email: config.email,
      password: config.password,
      cdpEndpoint: config.cdpEndpoint,
      chromiumExecutablePath: config.chromiumExecutablePath,
      graphqlUrl: config.graphqlUrl,
      ttlMs: config.tokenTtlMs,
      cachePath: config.tokenCachePath,
      validateCachedToken: config.validateCachedToken,
    });
  }

  // auto mode: prefer static token if provided, otherwise login credentials
  if (config.token) {
    return new StaticTokenProvider(config.token);
  }

  if (config.email && config.password) {
    return new LoginTokenProvider({
      email: config.email,
      password: config.password,
      cdpEndpoint: config.cdpEndpoint,
      chromiumExecutablePath: config.chromiumExecutablePath,
      graphqlUrl: config.graphqlUrl,
      ttlMs: config.tokenTtlMs,
      cachePath: config.tokenCachePath,
      validateCachedToken: config.validateCachedToken,
    });
  }

  throw new Error(
    'No EXPA credentials configured. Provide EXPA_TOKEN (static token adapter) or EXPA_EMAIL + EXPA_PASSWORD (automated login adapter).',
  );
}
