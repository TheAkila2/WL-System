// LiftSync licensing: the desktop app's half of the Google + activation code
// gate. Both values below are safe to ship in the client build - the client
// ID is a public identifier (not a secret, PKCE flow), and the public key
// can only verify signatures, never produce them. See the plan's Security
// section for why this is the correct asymmetric design.

export const LICENSE_API_URL = 'https://lifting-social-backend.vercel.app/api';

export const LIFTSYNC_GOOGLE_CLIENT_ID =
  '537370536915-ni048idg3qmutsvvje3s589tnt8fcb7m.apps.googleusercontent.com';

export const LICENSE_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAtbUYiPCpCg5/8/lZFuxv3qtm82Ooj/83vAzLfArO6Wk=
-----END PUBLIC KEY-----
`;

// If a cached license is found to have expired while the app was already
// running (not at a fresh launch), we never hard-block mid-session - only
// show a banner. This also bounds how long a "valid" cached license is
// trusted without the app at least attempting to re-verify online.
export const LICENSE_OPPORTUNISTIC_VERIFY_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6h
