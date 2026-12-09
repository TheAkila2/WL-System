import { loadOrCreateConfig, updateConfig as persistUpdate } from './runtimeConfig.js';

let cached = null;

export function getConfig() {
  if (!cached) cached = loadOrCreateConfig();
  return cached;
}

export function updateConfig(partial) {
  cached = persistUpdate(partial);
  return cached;
}
