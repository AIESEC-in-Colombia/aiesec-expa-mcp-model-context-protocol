import type { ExpaMcpConfig } from '../config.js';
import { OAuth2TokenProvider } from './oauth2-token-provider.js';
import { InteractivePopupTokenProvider } from './popup-token-provider.js';
import { RemoteTokenProvider } from './remote-token-provider.js';
import { StaticTokenProvider } from './static-token-provider.js';
import type { TokenProvider } from './token-provider.js';

export function createTokenProvider(config: ExpaMcpConfig): TokenProvider {
  if (config.authMode === 'token') {
    if (!config.token) {
      throw new Error('EXPA_AUTH_MODE=token requires EXPA_TOKEN (or EXPA_ACCESS_TOKEN) to be set.');
    }
    return new StaticTokenProvider(config.token);
  }

  if (config.authMode === 'oauth') {
    if (!config.oauthClientId) {
      throw new Error('EXPA_AUTH_MODE=oauth requires EXPA_OAUTH_CLIENT_ID to be set.');
    }
    return new OAuth2TokenProvider({
      clientId: config.oauthClientId,
      clientSecret: config.oauthClientSecret,
      authorizeUrl: config.oauthAuthorizeUrl,
      tokenUrl: config.oauthTokenUrl,
      redirectUri: config.oauthRedirectUri,
      scope: config.oauthScope,
      ttlMs: config.tokenTtlMs,
      timeoutMs: config.popupTimeoutMs,
      cachePath: config.tokenCachePath,
      openBrowser: config.openBrowser,
    });
  }

  if (config.authMode === 'remote') {
    if (!config.tokenEndpoint) {
      throw new Error('EXPA_AUTH_MODE=remote requires EXPA_TOKEN_ENDPOINT to be set.');
    }
    return new RemoteTokenProvider({
      endpoint: config.tokenEndpoint,
      authHeader: config.tokenEndpointAuth,
      ttlMs: config.tokenTtlMs,
    });
  }

  if (config.authMode === 'popup') {
    return new InteractivePopupTokenProvider({
      graphqlUrl: config.graphqlUrl,
      ttlMs: config.tokenTtlMs,
      timeoutMs: config.popupTimeoutMs,
      cachePath: config.tokenCachePath,
      validateCachedToken: config.validateCachedToken,
      openBrowser: config.openBrowser,
    });
  }

  // auto mode: static token -> OAuth2 client -> remote endpoint -> interactive browser popup
  if (config.token) {
    return new StaticTokenProvider(config.token);
  }
  if (config.oauthClientId) {
    return new OAuth2TokenProvider({
      clientId: config.oauthClientId,
      clientSecret: config.oauthClientSecret,
      authorizeUrl: config.oauthAuthorizeUrl,
      tokenUrl: config.oauthTokenUrl,
      redirectUri: config.oauthRedirectUri,
      scope: config.oauthScope,
      ttlMs: config.tokenTtlMs,
      timeoutMs: config.popupTimeoutMs,
      cachePath: config.tokenCachePath,
      openBrowser: config.openBrowser,
    });
  }
  if (config.tokenEndpoint) {
    return new RemoteTokenProvider({
      endpoint: config.tokenEndpoint,
      authHeader: config.tokenEndpointAuth,
      ttlMs: config.tokenTtlMs,
    });
  }

  return new InteractivePopupTokenProvider({
    graphqlUrl: config.graphqlUrl,
    ttlMs: config.tokenTtlMs,
    timeoutMs: config.popupTimeoutMs,
    cachePath: config.tokenCachePath,
    validateCachedToken: config.validateCachedToken,
    openBrowser: config.openBrowser,
  });
}
