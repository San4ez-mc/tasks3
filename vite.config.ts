import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Strangler: у dev проксі /api → живий PHP-бекенд трекера, щоб фронт їв те саме /api/v1.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5300,
    proxy: {
      '/api': {
        target: process.env.TRACKER_API || 'https://tasks.fineko.space',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
