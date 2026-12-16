import path from 'path';
import fs from 'fs';
import os from 'os';

// The OS-default location - always fixed, never itself relocatable, since it
// has to be findable before we know where the real (possibly moved) data
// lives. Holds only location.json (the pointer, see below).
function resolveDefaultUserDataDir() {
  if (process.env.WL_USER_DATA_DIR) return process.env.WL_USER_DATA_DIR;

  const platform = os.platform();
  if (platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'WL System Desktop');
  }
  if (platform === 'win32') {
    return path.join(process.env.APPDATA || os.homedir(), 'WL System Desktop');
  }
  return path.join(os.homedir(), '.wl-system-desktop');
}

export const defaultUserDataDir = resolveDefaultUserDataDir();
export const locationPointerPath = path.join(defaultUserDataDir, 'location.json');

// If the user has relocated their data folder (Settings > Local Storage),
// location.json at the fixed default path points at the real folder.
// process.env.WL_USER_DATA_DIR (dev/test override) always wins over a
// relocation, matching the previous behavior exactly.
function resolveUserDataDir() {
  if (process.env.WL_USER_DATA_DIR) return process.env.WL_USER_DATA_DIR;

  try {
    const raw = fs.readFileSync(locationPointerPath, 'utf-8');
    const { dataDir } = JSON.parse(raw);
    if (dataDir && fs.existsSync(dataDir)) return dataDir;
  } catch {
    // No pointer file yet, or it's unreadable/invalid - fall back to default.
  }
  return defaultUserDataDir;
}

export const userDataDir = resolveUserDataDir();
export const dbPath = path.join(userDataDir, 'wl-system.db');
export const uploadsDir = path.join(userDataDir, 'uploads');
export const configPath = path.join(userDataDir, 'config.json');

export function ensureDirs() {
  fs.mkdirSync(userDataDir, { recursive: true });
  fs.mkdirSync(uploadsDir, { recursive: true });
  for (const bucket of ['athletes', 'competitions', 'teams']) {
    fs.mkdirSync(path.join(uploadsDir, bucket), { recursive: true });
  }
}
