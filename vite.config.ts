import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const useProxy = command === 'serve' && mode === 'local-proxy';

  // '/api'가 붙지 않은 순수 백엔드 호스트 주소만 사용
  const proxyTarget = (
    env.VITE_PROXY_TARGET || 'http://localhost:3000'
  ).replace(/\/api\/?$/, '');

  return {
    plugins: [react()],
    base: env.VITE_BASE_PATH || process.env.VITE_BASE_PATH || '/',
    server: {
      port: 5174,
      proxy: useProxy
        ? {
            '/api': {
              target: proxyTarget,
              changeOrigin: true,
              secure: proxyTarget.startsWith('https://'),
            },
          }
        : undefined,
    },
  };
});