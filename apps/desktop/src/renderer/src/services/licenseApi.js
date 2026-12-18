import api from './api';

// All licensing calls go through this install's own local server, which
// proxies to the real remote licensing API server-side. The renderer
// deliberately never calls the remote API directly - it runs under a strict
// default Content-Security-Policy (helmet()) that only permits requests back
// to this local server, and that's the right default to keep rather than
// carve a CSP exception into for one feature.

export async function googleSignIn() {
  const { code, codeVerifier, redirectUri } = await window.liftsync.googleSignIn();
  const { data } = await api.post('/license/google-auth', { code, codeVerifier, redirectUri });
  return data; // { pendingToken, email, name, avatar }
}

export async function activateLicense(pendingToken, code) {
  const { data } = await api.post('/license/activate', { pendingToken, code });
  return data; // { payload, signature }
}

export async function verifyLicenseOnline(email, googleId) {
  const { data } = await api.post('/license/verify-remote', { email, googleId });
  return data; // { payload, signature }
}

export async function renewLicense(googleId, code) {
  const { data } = await api.post('/license/renew', { googleId, code });
  return data; // { payload, signature }
}

// --- Local server (cached license state) -----------------------------------
export async function getLicenseStatus() {
  const { data } = await api.get('/license/status');
  return data.data; // { state, reason? }
}

export async function getLicenseInfo() {
  const { data } = await api.get('/license/info');
  return data.data; // { email, name, expiresAt, status } | null
}

export async function storeLicense(payload, signature) {
  const { data } = await api.post('/license/store', { payload, signature });
  return data.data;
}

export async function clearLicense() {
  const { data } = await api.post('/license/clear');
  return data.data;
}
