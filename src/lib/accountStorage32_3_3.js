/** Scoped persistence, not encryption. Legacy data belongs to the guest workspace. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let current = 'guest';

export function accountScope(userId) {
  if (userId === null || userId === undefined) return 'guest';
  if (typeof userId !== 'string' || !UUID.test(userId)) throw new Error('Conta inválida.');
  return userId.toLowerCase();
}

export function activateStorageScope(scope) {
  current = accountScope(scope === 'guest' ? null : scope);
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
    getItem: (key) => base.getItem(scopedKey(key, fixed)),
    setItem: (key, value) => base.setItem(scopedKey(key, fixed), value),
    removeItem: (key) => base.removeItem(scopedKey(key, fixed)),
    key: (index) => keys()[index] ?? null,
    get length() { return keys().length; },
  };
}
