import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 7700,
    proxy: {
      // El frontend llama /api/* y Vite lo reenvía al backend NestJS en :7701.
      '/api': {
        target: 'http://localhost:7701',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ''),
      },
    },
  },
});
