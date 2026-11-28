import { scopedStorage } from './accountStorage32_3_3.js';

export const HAPTICS_KEY = 'haptics-settings';

export function hapticsEnabled() {
  try {
    const raw = scopedStorage().getItem(`nexo_${HAPTICS_KEY}`);
    return raw === null ? true : JSON.parse(raw)?.enabled !== false;
  } catch {
    return true;
  }
}

export function vibrate(pattern) {
  if (!hapticsEnabled()) return false;
  return globalThis.navigator?.vibrate?.(pattern) ?? false;
}
