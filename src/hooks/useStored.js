import React from 'react';

const get = (k, fallback) => {
  try {
    return JSON.parse(localStorage.getItem('nexo_' + k)) ?? fallback;
  } catch {
    return fallback;
  }
};

const set = (k, value) => {
  try {
    localStorage.setItem('nexo_' + k, JSON.stringify(value));
  } catch {}
};

export const useStored = (key, fallback) => {
  const [value, setValue] = React.useState(() => get(key, fallback));
  React.useEffect(() => {
    set(key, value);
  }, [key, value]);
  return [value, setValue];
};

export const storage = { get, set };
