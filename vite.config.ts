import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => {
  const isDevServer = command === 'serve';
  const proxyTarget = isDevServer
    ? 'http://localhost:3000'
    : 'https://mcp-tojeong-backend.fly.dev';

  return {
    plugins: [react()],
    base: process.env.VITE_BASE_PATH || '/',
    server: {
      port: 5174,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          secure: proxyTarget.startsWith('https://'),
        },
      },
    },
  };
});