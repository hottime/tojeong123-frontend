import legacy from '@vitejs/plugin-legacy';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), legacy({ targets: ['defaults', 'not IE 11'] })],
  server: {
    host: '0.0.0.0',
    port: 8100,
    proxy: {
      '/api': {
        target: 'https://mcp-tojeong-backend.fly.dev',
        changeOrigin: true,
        secure: true,
      },
    },
  },
});