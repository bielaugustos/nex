import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo.png'],
      manifest: {
        name: 'Nexo • Foco, hábitos e oportunidades',
        short_name: 'Nexo',
        description: 'Organize seu foco, hábitos, notas e oportunidades.',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#fff8f0',
        background_color: '#fff8f0',
        icons: [
          {
            src: '/logo.png',
            sizes: '1680x1680',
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
