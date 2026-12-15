import React from 'react';
import { currentStorageScope, scopedStorage } from '../lib/accountStorage32_3_3.js';
import { captureLocalChanges } from '../lib/localSyncCapture32_4_6.mjs';
import { readStoredValue, writeStoredValue } from '../lib/storageHealth.js';

export const useStored = (key, fallback) => {
  const owner = React.useRef(currentStorageScope()).current;
  const initial = React.useRef(null);
  if (initial.current === null) initial.current = readStoredValue(scopedStorage(localStorage, owner), key, fallback);
  const [value, setValue] = React.useState(() => initial.current.value);
  const lastPersisted = React.useRef(initial.current.value);

  React.useEffect(() => {
    const handleStoredChange = (event) => {
      const detail = event.detail;
      if (!detail || detail.key !== key || detail.scope !== owner || currentStorageScope() !== owner) return;
      lastPersisted.current = detail.value;
      setValue(detail.value);
    };
    window.addEventListener('nexo:stored-change', handleStoredChange);
    return () => window.removeEventListener('nexo:stored-change', handleStoredChange);
  }, [key, owner]);

  React.useEffect(() => {
    if (initial.current.blocked || currentStorageScope() !== owner) return;
    const saved = writeStoredValue(scopedStorage(localStorage, owner), key, value);
    if (!saved) return;
    const prior = lastPersisted.current;
    lastPersisted.current = value;
    if (prior === value) return;
    try {
      captureLocalChanges(localStorage, {
        userId: owner,
        key,
        previous: prior,
        next: value,
      });
    } catch (error) {
      console.warn('[NEXO sync] Não foi possível registrar a alteração na fila:', error);
    }
    window.dispatchEvent(new CustomEvent('nexo:stored-change', {
      detail: { key, scope: owner, value },
    }));
  }, [key, value, owner]);
  return [value, setValue];
};

export const storage = {
  get: (key, fallback) => readStoredValue(scopedStorage(), key, fallback).value,
  set: (key, value) => writeStoredValue(scopedStorage(), key, value),
};
