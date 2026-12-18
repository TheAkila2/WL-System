import { getLicenseStatus, getLicenseInfo, storeLicense, clearLicense } from '../services/license.js';
import { LICENSE_API_URL } from '../config/licensing.js';

// Proxies to the real licensing API. Done server-side (Node's fetch, not the
// renderer's) deliberately - the renderer runs under a strict default CSP
// (helmet()) that only allows requests back to this local server, and that's
// the right default to keep rather than carve exceptions into for one
// feature. The remote response is relayed back to the renderer as-is.
async function proxyToLicenseApi(res, path, body) {
  try {
    const upstream = await fetch(`${LICENSE_API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await upstream.json().catch(() => ({}));
    res.status(upstream.status).json(data);
  } catch (err) {
    res.status(502).json({ message: 'Could not reach the licensing server. Check your internet connection.' });
  }
}

// @desc    Current license status (valid / blocked / grace / no-license / tampered).
// Unauthenticated - this runs before any local login exists, and the local
// server is only reachable from this machine.
// @route   GET /api/license/status
// @access  Public (local-only)
export const getStatus = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: getLicenseStatus() });
  } catch (error) {
    next(error);
  }
};

// @desc    Licensed email/name/expiry, for display in Settings.
// @route   GET /api/license/info
// @access  Public (local-only)
export const getInfo = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: getLicenseInfo() });
  } catch (error) {
    next(error);
  }
};

// @desc    Caches a freshly-signed license payload from the licensing API
// (after /activate or /verify on the remote server).
// @route   POST /api/license/store
// @access  Public (local-only)
export const postStore = async (req, res, next) => {
  try {
    const { payload, signature } = req.body;
    if (!payload || !signature) {
      return res.status(400).json({ success: false, error: { message: 'Missing payload or signature' } });
    }
    storeLicense(payload, signature);
    res.status(200).json({ success: true, data: getLicenseStatus() });
  } catch (error) {
    next(error);
  }
};

// @desc    Proxies the Google sign-in code exchange to the licensing API.
// @route   POST /api/license/google-auth
// @access  Public (local-only)
export const postGoogleAuth = (req, res) => proxyToLicenseApi(res, '/liftsync/auth/google', req.body);

// @desc    Proxies activation-code redemption to the licensing API.
// @route   POST /api/license/activate
// @access  Public (local-only)
export const postActivate = (req, res) => proxyToLicenseApi(res, '/liftsync/activate', req.body);

// @desc    Proxies renewal with a new code (already-licensed install) to the
// licensing API.
// @route   POST /api/license/renew
// @access  Public (local-only)
export const postRenew = (req, res) => proxyToLicenseApi(res, '/liftsync/renew', req.body);

// @desc    Deactivates this install (clears the cached license). The next
// launch/check will require signing in with Google and an activation code
// again. Does not revoke the code itself.
// @route   POST /api/license/clear
// @access  Public (local-only)
export const postClear = async (req, res, next) => {
  try {
    clearLicense();
    res.status(200).json({ success: true, data: getLicenseStatus() });
  } catch (error) {
    next(error);
  }
};

// @desc    Proxies an opportunistic online re-verify to the licensing API.
// @route   POST /api/license/verify-remote
// @access  Public (local-only)
export const postVerifyRemote = (req, res) => proxyToLicenseApi(res, '/liftsync/verify', req.body);
