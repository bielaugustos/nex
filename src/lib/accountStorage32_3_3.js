/** Scoped persistence, not encryption. Legacy data belongs to the guest workspace. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ONBOARDING_KEYS = Object.freeze({
  focus: 'nexo-focus-onboarding-v1',
  rules: 'rules-onboarding-v1',
});
let current = 'guest';

function onboardingCompleted(key, value) {
  try {
    const parsed = JSON.parse(value);
    return key === ONBOARDING_KEYS.focus
      ? parsed?.status === 'done' || parsed?.status === 'skipped'
      : parsed?.status === 'finished';
  } catch {
    return false;
  }
}

export function migrateCompletedOnboarding(base, scope) {
  if (!base || scope === 'guest') return;
  for (const key of Object.values(ONBOARDING_KEYS)) {
    if (base.getItem(key) !== null) continue;
    const legacyValue = base.getItem(`nexo:account:${scope}:${key}`);
    if (legacyValue !== null && onboardingCompleted(key, legacyValue)) {
      base.setItem(key, legacyValue);
    }
  }
}

export function accountScope(userId) {
  if (userId === null || userId === undefined) return 'guest';
  if (typeof userId !== 'string' || !UUID.test(userId)) throw new Error('Conta inválida.');
  return userId.toLowerCase();
}

export function activateStorageScope(scope) {
  current = accountScope(scope === 'guest' ? null : scope);
  const base = typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage;
  migrateCompletedOnboarding(base, current);
}

export function currentStorageScope() {
  return current;
}

export function scopedKey(key, scope = current) {
  if (scope === 'guest') return key;
  // NEXO_34_75_SCOPED_PRIVATE_KEYS
  const privatePrefixes = [
    'nexo_',
    'nexo-',
    'nexo:diary-draft:',
    'focus-',
    'plan-',
    'diary-',
    'job-',
    'rules-',
  ];
  if (!privatePrefixes.some((prefix) => key.startsWith(prefix))) return key;
  return `nexo:account:${scope}:${key}`;
}

export function scopedStorage(base = localStorage, scope = current) {
  const fixed = accountScope(scope === 'guest' ? null : scope);
  const prefix = fixed === 'guest' ? '' : `nexo:account:${fixed}:`;
  migrateCompletedOnboarding(base, fixed);
  const keys = () => {
    const result = [];
    for (let index = 0; index < base.length; index += 1) {
      const key = base.key(index);
      if (key && (fixed === 'guest' ? !key.startsWith('nexo:account:') : key.startsWith(prefix))) {
        result.push(fixed === 'guest' ? key : key.slice(prefix.length));
      }
    }
    return result;
  };
  return {
    getItem: (key) => {
      if (fixed !== 'guest' && Object.values(ONBOARDING_KEYS).includes(key)) {
        const globalValue = base.getItem(key);
        if (globalValue !== null && onboardingCompleted(key, globalValue)) return globalValue;
      }
      return base.getItem(scopedKey(key, fixed));
    },
    setItem: (key, value) => {
      if (Object.values(ONBOARDING_KEYS).includes(key) && onboardingCompleted(key, value)) {
        base.setItem(key, value);
        return;
      }
      base.setItem(scopedKey(key, fixed), value);
    },
    removeItem: (key) => {
      base.removeItem(scopedKey(key, fixed));
      if (Object.values(ONBOARDING_KEYS).includes(key)) base.removeItem(key);
    },
    key: (index) => keys()[index] ?? null,
    get length() { return keys().length; },
  };
}
