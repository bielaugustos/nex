const listeners = new Set();
let issue = null;

export function getStorageIssue() {
  return issue;
}

export function subscribeStorageIssue(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function reportStorageIssue(key, reason) {
  issue = { key, reason };
  listeners.forEach((listener) => listener());
}

export function clearStorageIssue() {
  issue = null;
  listeners.forEach((listener) => listener());
}

export function readStoredValue(store, key, fallback) {
  try {
    const raw = store.getItem(`nexo_${key}`);
    if (raw === null) return { value: fallback, blocked: false };
    const value = JSON.parse(raw);
    return { value: value ?? fallback, blocked: false };
  } catch {
    reportStorageIssue(key, 'read');
    return { value: fallback, blocked: true };
  }
}

export function writeStoredValue(store, key, value) {
  try {
    const serialized = JSON.stringify(value);
    if (typeof serialized !== 'string') throw new Error('Não serializável');
    store.setItem(`nexo_${key}`, serialized);
    return true;
  } catch {
    reportStorageIssue(key, 'write');
    return false;
  }
}
