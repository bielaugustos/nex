import React from 'react';
import { readStoredValue, writeStoredValue } from '../lib/storageHealth.js';

export const useStored = (key, fallback) => {
  const initial = React.useRef(null);
  if (initial.current === null) initial.current = readStoredValue(localStorage, key, fallback);
  const [value, setValue] = React.useState(() => initial.current.value);
  React.useEffect(() => {
    if (!initial.current.blocked) writeStoredValue(localStorage, key, value);
  }, [key, value]);
  return [value, setValue];
};

export const storage = {
  get: (key, fallback) => readStoredValue(localStorage, key, fallback).value,
  set: (key, value) => writeStoredValue(localStorage, key, value),
};
