import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// In development we proxy every `/api/*` request to the backend and strip the
// `/api` prefix (the Spring Boot controllers are mounted at the root).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = (env.VITE_PROXY_TARGET || 'https://api.rith-dev-404.website')
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '');
  const proxy = {
    '/api': {
      target,
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
    },
    // Product images are served by the backend at /images/{id}.
    '/images': {
      target,
      changeOrigin: true,
    },
  };

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      proxy,
    },
    // `vite preview` does not reuse server.proxy, so mirror it here too.
    preview: {
      port: 4173,
      proxy,
    },
  };
});
