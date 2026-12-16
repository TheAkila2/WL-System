import axios from 'axios';
import api from './api';

// The real LiftSync licensing backend - unlike the rest of the app, this one
// genuinely needs the internet (Google sign-in + activation code can only
// ever happen online). Separate instance from ./api, which talks to this
// install's own local server.
const LICENSE_API_URL =
  import.meta.env.VITE_LICENSE_API_URL || 'https://lifting-social-backend.vercel.app/api';

const remote = axios.create({ baseURL: LICENSE_API_URL, timeout: 30000 });

export async function googleSignIn() {
  const { code, codeVerifier, redirectUri } = await window.liftsync.googleSignIn();
  const { data } = await remote.post('/liftsync/auth/google', { code, codeVerifier, redirectUri });
  return data; // { pendingToken, email, name, avatar }
}

export async function activateLicense(pendingToken, code) {
  const { data } = await remote.post('/liftsync/activate', { pendingToken, code });
  return data; // { payload, signature }
}

export async function verifyLicenseOnline(email, googleId) {
  const { data } = await remote.post('/liftsync/verify', { email, googleId });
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
