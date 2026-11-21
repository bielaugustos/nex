import React from 'react';
import { createRoot } from 'react-dom/client';
import AccountWorkspace from './components/AccountWorkspace32_3_3.jsx';
import './styles/main.css';
import { registerSW } from 'virtual:pwa-register';

if (import.meta.env.PROD) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AccountWorkspace />
  </React.StrictMode>
);
