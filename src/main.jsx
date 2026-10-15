import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { NexoProvider } from './store/NexoContext.jsx';
import './styles/main.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <NexoProvider>
      <App />
    </NexoProvider>
  </React.StrictMode>
);
