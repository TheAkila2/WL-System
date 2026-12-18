const { contextBridge, ipcRenderer } = require('electron');

// Minimal surface - the renderer talks to the local server over plain
// HTTP/WebSocket like any browser client; it doesn't need Node APIs, except
// for revealing the local data folder in Finder/Explorer from Settings.
contextBridge.exposeInMainWorld('liftsync', {
  appVersion: process.env.npm_package_version || null,
  platform: process.platform,
  openDataFolder: () => ipcRenderer.invoke('open-data-folder'),
  chooseDataFolder: () => ipcRenderer.invoke('choose-data-folder'),
  moveDataFolder: (targetDir) => ipcRenderer.invoke('move-data-folder', targetDir),
  googleSignIn: () => ipcRenderer.invoke('google-sign-in'),
  openVenueDisplay: (view) => ipcRenderer.invoke('open-venue-display', view),
});
