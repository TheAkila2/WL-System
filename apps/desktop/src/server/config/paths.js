import path from 'path';
import fs from 'fs';
import os from 'os';

// Electron's app.getPath('userData') isn't available when running this server
// standalone (node app.js, during dev/testing) since that API only exists in
// the Electron main process - fall back to a local .data folder in that case,
// so the server works identically in and out of Electron.
function resolveUserDataDir() {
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
