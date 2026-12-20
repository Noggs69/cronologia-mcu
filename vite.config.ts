import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const API_TARGET = `http://localhost:${process.env.PORT ?? '8787'}`;

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist/client',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    // En desarrollo, Vite sirve el frontend y reenvía la API al servidor Fastify.
    proxy: { '/api': API_TARGET },
  },
});
