import { getConfig } from '../config/index.js';
import logger from '../utils/logger.js';

// Optional, off-by-default: pushes the live leaderboard to a Lifting Social
// event page while a competition is running. Failure here must never affect
// the local competition - this is fire-and-forget with its own short
// timeout and a single retry, same pattern as the original web app's
// liftingSocialSync.service.js.
const TIMEOUT_MS = 5000;
const MAX_RETRIES = 1;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function postWithRetry(url, payload, apiKey, attempt = 0) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Website sync endpoint returned ${res.status}`);
  } catch (error) {
    if (attempt < MAX_RETRIES) {
      await sleep(500);
      return postWithRetry(url, payload, apiKey, attempt + 1);
    }
    logger.warn(`Website sync push failed (non-fatal): ${error.message}`);
  } finally {
    clearTimeout(timeout);
  }
}

// Parked "coming soon" (see WebsiteSyncSettings.jsx) - the receiving side
// (theliftingsocial.com's /live pages) reads from a different Supabase data
// model than this push targets, so it would silently go nowhere. Hard-disabled
// here too, in case a config file from before this was parked still has
// websiteSyncEnabled: true saved in it.
const FEATURE_ENABLED = false;

export function pushLeaderboard(sessionId, leaderboard) {
  if (!FEATURE_ENABLED) return;
  const { websiteSyncEnabled, websiteSyncUrls, websiteSyncApiKey } = getConfig();
  if (!websiteSyncEnabled || !websiteSyncUrls?.length || !websiteSyncApiKey) return;

  const payload = { type: 'leaderboard', sessionId, leaderboard, pushedAt: new Date().toISOString() };
  for (const url of websiteSyncUrls) {
    postWithRetry(url, payload, websiteSyncApiKey).catch(() => {});
  }
}
