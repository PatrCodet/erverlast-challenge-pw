import type { GoogleOAuthConfig } from '@/types';

export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/gmail.send',
].join(' ');

const REDIRECT_URI = 'urn:ietf:wg:oauth:2.0:oob';

/**
 * Generate OAuth Authorization URL for desktop app flow
 */
export function getAuthUrl(clientId: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: GOOGLE_SCOPES,
    access_type: 'offline',
    prompt: 'consent',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Exchange authorization code for access + refresh tokens
 */
export async function exchangeCodeForTokens(
  clientId: string,
  clientSecret: string,
  code: string
): Promise<{ accessToken: string; refreshToken: string; expiresIn: number }> {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: REDIRECT_URI,
      grant_type: 'authorization_code',
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error_description || 'Failed to exchange code for tokens');
  }

  const data = await response.json();
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresIn: data.expires_in,
  };
}

/**
 * Refresh an expired access token
 */
export async function refreshAccessToken(
  clientId: string,
  clientSecret: string,
  refreshToken: string
): Promise<{ accessToken: string; expiresIn: number }> {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error_description || 'Failed to refresh token');
  }

  const data = await response.json();
  return {
    accessToken: data.access_token,
    expiresIn: data.expires_in,
  };
}

/**
 * Get a valid access token, refreshing if expired.
 * Returns the token and optionally updated config if refresh happened.
 */
export async function getValidToken(
  googleOAuth: GoogleOAuthConfig | undefined
): Promise<{ token: string; updatedConfig?: Partial<GoogleOAuthConfig> }> {
  if (!googleOAuth || !googleOAuth.accessToken || !googleOAuth.refreshToken) {
    throw new Error('Not authenticated with Google. Please connect your account.');
  }

  // Check if token is still valid (with 60s buffer)
  const now = Date.now();
  if (googleOAuth.tokenExpiry && now < googleOAuth.tokenExpiry - 60_000) {
    return { token: googleOAuth.accessToken };
  }

  // Token expired or about to expire — refresh
  const { accessToken, expiresIn } = await refreshAccessToken(
    googleOAuth.clientId,
    googleOAuth.clientSecret,
    googleOAuth.refreshToken
  );

  return {
    token: accessToken,
    updatedConfig: {
      accessToken,
      tokenExpiry: Date.now() + expiresIn * 1000,
    },
  };
}

/**
 * Check if Google account is connected (tokens present)
 */
export function isGoogleConnected(googleOAuth: GoogleOAuthConfig | undefined): boolean {
  if (!googleOAuth) return false;
  return Boolean(googleOAuth.accessToken && googleOAuth.refreshToken);
}
