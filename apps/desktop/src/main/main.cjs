const { app, BrowserWindow, dialog, ipcMain, shell, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const crypto = require('crypto');

let mainWindow = null;
let httpServerRef = null;
let getConfig = null;
let closeDb = null;
let userDataDir = null;
let defaultUserDataDir = null;
let locationPointerPath = null;
let liftsyncGoogleClientId = null;

function appUrl() {
  const { port } = getConfig();
  return `http://localhost:${port}/`;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: 'LiftSync',
    // Traffic lights overlaid on the content instead of a separate grey
    // title-bar strip, matching native macOS app chrome (the sidebar runs
    // flush to the top edge) rather than looking like a browser window.
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 16 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // The renderer's React Router uses the History API, which needs a real
  // HTTP origin to resolve paths correctly - served by our own local
  // server rather than loaded via file://. First-run setup is now a
  // regular route (/setup) inside that same app, not a separate page.
  mainWindow.loadURL(appUrl());

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function bootstrap() {
  // The server/db layers are ESM ("type": "module"); this entry point is
  // CommonJS because `import ... from 'electron'` crashes under Node's
  // native ESM loader in the Electron main process (Electron's special
  // 'electron' module interception only hooks CJS's Module._load, not the
  // ESM loader) - dynamic import() from CJS into ESM works fine, though.
  const serverApp = await import('../server/app.js');
  const dbConnection = await import('../server/db/connection.js');
  const config = await import('../server/config/index.js');
  const paths = await import('../server/config/paths.js');
  const licensing = await import('../server/config/licensing.js');
  getConfig = config.getConfig;
  closeDb = dbConnection.closeDb;
  userDataDir = paths.userDataDir;
  defaultUserDataDir = paths.defaultUserDataDir;
  locationPointerPath = paths.locationPointerPath;
  liftsyncGoogleClientId = licensing.LIFTSYNC_GOOGLE_CLIENT_ID;

  try {
    const { httpServer } = await serverApp.startServer();
    httpServerRef = httpServer;
  } catch (err) {
    const portHint = /EADDRINUSE/i.test(err.message)
      ? 'Port 47293 is already in use by another application.'
      : 'This is usually a corrupted install - try reinstalling LiftSync.';
    dialog.showErrorBox(
      'LiftSync failed to start',
      `The local server could not start.\n\n${portHint}\n\n${err.message}`
    );
    app.quit();
    return;
  }

  createWindow();
}

ipcMain.handle('open-data-folder', () => {
  if (userDataDir) shell.openPath(userDataDir);
});

ipcMain.handle('choose-data-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
    title: 'Choose a new location for LiftSync data',
  });
  if (result.canceled || !result.filePaths[0]) return null;
  return result.filePaths[0];
});

// Moves the data folder (DB, uploads, config) to a new location and relaunches
// the app so every connection/path re-initializes cleanly from there. Never
// deletes the old folder - that's left in place as a safety net.
ipcMain.handle('move-data-folder', async (_event, targetDir) => {
  if (!targetDir || !userDataDir) return { ok: false, error: 'Invalid target folder' };
  if (path.resolve(targetDir) === path.resolve(userDataDir)) {
    return { ok: false, error: 'That is already the current data folder' };
  }

  try {
    fs.mkdirSync(targetDir, { recursive: true });
    const existing = fs.readdirSync(targetDir);
    if (existing.length > 0) {
      return { ok: false, error: 'The chosen folder is not empty. Pick an empty or new folder.' };
    }

    closeDb?.();
    fs.cpSync(userDataDir, targetDir, { recursive: true });
    fs.mkdirSync(defaultUserDataDir, { recursive: true });
    fs.writeFileSync(locationPointerPath, JSON.stringify({ dataDir: targetDir }, null, 2));

    app.relaunch();
    app.exit(0);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

function base64url(buffer) {
  return buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Google sign-in via the standard installed-app pattern: a temporary
// loopback HTTP server catches the redirect, the actual consent screen opens
// in the user's real browser (Google blocks OAuth in embedded webviews).
// PKCE (code_verifier/code_challenge) is used instead of a client secret,
// since LiftSync's OAuth client is registered as a "Desktop app" type, which
// per Google's own docs can't keep a secret confidential.
ipcMain.handle('google-sign-in', () => {
  if (!liftsyncGoogleClientId) {
    return Promise.reject(new Error('Google sign-in is not configured'));
  }

  const codeVerifier = base64url(crypto.randomBytes(32));
  const codeChallenge = base64url(crypto.createHash('sha256').update(codeVerifier).digest());

  return new Promise((resolve, reject) => {
    let settled = false;
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      server.close();
      reject(new Error('Sign-in timed out. Please try again.'));
    }, 5 * 60 * 1000);

    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname !== '/oauth/callback') {
        res.writeHead(404);
        res.end();
        return;
      }

      const code = url.searchParams.get('code');
      const oauthError = url.searchParams.get('error');
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(
        '<html><body style="font-family:-apple-system,sans-serif;text-align:center;padding-top:80px;color:#1d1d1f">' +
          '<h2>You can close this tab</h2><p>Return to LiftSync to continue.</p></body></html>'
      );

      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      server.close();

      if (oauthError || !code) {
        reject(new Error(oauthError || 'No authorization code received'));
      } else {
        resolve({ code, codeVerifier, redirectUri });
      }
    });

    let redirectUri;
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      redirectUri = `http://127.0.0.1:${port}/oauth/callback`;

      const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      authUrl.searchParams.set('client_id', liftsyncGoogleClientId);
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', 'openid email profile');
      authUrl.searchParams.set('code_challenge', codeChallenge);
      authUrl.searchParams.set('code_challenge_method', 'S256');
      shell.openExternal(authUrl.toString());
    });
  });
});

// Opens a venue-display window (view: 'scoreboard' | 'intro'), for a
// projector/second monitor at the venue. Meant to be opened once per
// competition day, not per-session - the page itself follows whichever
// session the Technical Panel's "Display" button marks active. Re-focuses
// the existing window for that view instead of opening a duplicate.
const venueDisplayWindows = {};

ipcMain.handle('open-venue-display', (_event, view) => {
  const existing = venueDisplayWindows[view];
  if (existing && !existing.isDestroyed()) {
    existing.focus();
    return { ok: true, reused: true };
  }

  const displays = screen.getAllDisplays();
  const primary = screen.getPrimaryDisplay();
  const secondary = displays.find((d) => d.id !== primary.id);

  const win = new BrowserWindow({
    ...(secondary
      ? { x: secondary.bounds.x, y: secondary.bounds.y, width: secondary.bounds.width, height: secondary.bounds.height }
      : { width: 1280, height: 820 }),
    // Always real OS-level fullscreen, not just when a second display is
    // connected - a single-monitor rehearsal/test run should look the same
    // as the real venue setup.
    fullscreen: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadURL(`${appUrl()}venue-display/${view}`);
  venueDisplayWindows[view] = win;
  win.on('closed', () => {
    delete venueDisplayWindows[view];
  });
  return { ok: true, onSecondDisplay: !!secondary };
});

app.whenReady().then(bootstrap);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0 && getConfig) {
    createWindow();
  }
});

app.on('before-quit', () => {
  httpServerRef?.close();
  closeDb?.();
});
