import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  /* NEXO_PUSH_DEV_PROXY_30_2_9 */
  server: {
    proxy: {
      '/api/push': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: false,
        rewrite: (path) => path.replace(/^\/api\/push/, ''),
      },
    },
  },
  // Same-origin Web Push API during `vite preview` (production-like validation).
  preview: {
    proxy: {
      '/api/push': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: false,
        rewrite: (path) => path.replace(/^\/api\/push/, ''),
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['nex-logo.png', 'logo.svg', 'logo-192.png', 'logo-512.png', 'apple-touch-icon.png', 'nexo-push-worker.js'],
      workbox: { importScripts: ['nexo-push-worker.js'] },
      manifest: {
        name: 'Nexo • Foco, hábitos e oportunidades',
        short_name: 'Nexo',
        description: 'Organize seu foco, hábitos, notas e oportunidades.',
        lang: 'pt-BR',
        share_target: {
          action: '/',
          method: 'GET',
          params: { title: 'title', text: 'text', url: 'url' },
        },
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#fff8f0',
        background_color: '#121212',
        icons: [
          {
            src: '/logo.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
          {
            src: '/logo.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.js'],
  },
});
