import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  /* NEXO_PUSH_DEV_PROXY_30_2_9 */
  server: {
    hmr: true,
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
      // Não recarrega a aplicação automaticamente quando uma nova versão do SW aparece.
      registerType: 'prompt',
      includeAssets: ['nex-logo.png', 'logo.png', 'logo.svg', 'logo-192.png', 'logo-512.png', 'apple-touch-icon.png', 'background-logo-raw.png', 'nexo-push-worker.js', 'fonts/fonts.css', 'fonts/dm-sans-latin.woff2', 'fonts/dm-sans-italic-latin.woff2', 'fonts/roboto-latin.woff2', 'fonts/roboto-italic-latin.woff2', 'fonts/fira-code-latin.woff2'],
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
            src: '/logo.png',
            sizes: '872x872',
            type: 'image/png',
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
