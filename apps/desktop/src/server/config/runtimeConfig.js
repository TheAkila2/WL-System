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

const DEFAULTS = {
  jwtExpire: '30d',
  websiteSyncEnabled: false,
  websiteSyncUrls: [],
  websiteSyncApiKey: '',
  weightClassesMale: ['60', '65', '71', '79', '88', '94', '110', '110+'],
  weightClassesFemale: ['48', '53', '58', '63', '69', '77', '86', '86+'],
  athleteFieldsEnabled: {
    birth_date: true,
    team_id: true,
    id_number: true,
    registration_number: true,
    best_total: true,
    coach_name: true,
  },
  teamFieldsEnabled: {
    manager_name: true,
    manager_phone: true,
    age_category: true,
  },
};

// Generates (once, on first launch) and persists the JWT secret and local
// server port, rather than shipping either fixed in the installer. Every
// install gets its own secret. Existing config files from earlier versions
// are backfilled with any keys added since (e.g. website sync, weight
// classes) rather than only applying defaults to a brand-new file.
export function loadOrCreateConfig() {
  ensureDirs();
  let config = readConfig();
  let dirty = false;

  if (!config) {
    config = { jwtSecret: crypto.randomBytes(48).toString('hex'), port: DEFAULT_PORT, ...DEFAULTS };
    dirty = true;
  } else {
    for (const [key, value] of Object.entries(DEFAULTS)) {
      if (config[key] === undefined) {
        config[key] = value;
        dirty = true;
      }
    }
  }

  if (dirty) writeConfig(config);
  return config;
}

export function updateConfig(partial) {
  const current = readConfig() || loadOrCreateConfig();
  const next = { ...current, ...partial };
  writeConfig(next);
  return next;
}
