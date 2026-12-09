import fs from 'fs';
import crypto from 'crypto';
import { configPath, ensureDirs } from './paths.js';

const DEFAULT_PORT = 47293;

function readConfig() {
  if (!fs.existsSync(configPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch {
    return null;
  }
}

function writeConfig(config) {
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
}

// Generates (once, on first launch) and persists the JWT secret and local
// server port, rather than shipping either fixed in the installer. Every
// install gets its own secret.
export function loadOrCreateConfig() {
  ensureDirs();
  let config = readConfig();

  if (!config) {
    config = {
      jwtSecret: crypto.randomBytes(48).toString('hex'),
      port: DEFAULT_PORT,
      jwtExpire: '30d',
      websiteSyncEnabled: false,
      websiteSyncUrls: [],
      websiteSyncApiKey: '',
    };
    writeConfig(config);
  }

  return config;
}

export function updateConfig(partial) {
  const current = readConfig() || loadOrCreateConfig();
  const next = { ...current, ...partial };
  writeConfig(next);
  return next;
}
