import { getLicenseStatus, getLicenseInfo, storeLicense } from '../services/license.js';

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
