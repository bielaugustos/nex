import React from 'react';
import { createRoot } from 'react-dom/client';
import AccountWorkspace from './components/AccountWorkspace32_3_3.jsx';
import './styles/main.css';
import { registerSW } from 'virtual:pwa-register';

const nativeMatchMedia = window.matchMedia.bind(window);
window.matchMedia = (query) => {
  const mediaQuery = nativeMatchMedia(query);
  if (!query.includes('prefers-reduced-motion')) return mediaQuery;

  return new Proxy(mediaQuery, {
    get(target, property) {
      if (property === 'matches') return query.includes('no-preference');
      return Reflect.get(target, property, target);
    },
  });
};

if (import.meta.env.PROD) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AccountWorkspace />
  </React.StrictMode>
);
