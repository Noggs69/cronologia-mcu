import { defineConfig } from '@playwright/test';
import baseConfig from './playwright.config';

/**
 * Las mismas pruebas de interfaz, pero contra la versión estática servida por el
 * emulador local de Cloudflare Pages (`wrangler pages dev`), con su archivo `_headers`.
 * Igual que en la configuración principal, se compila sin credenciales de TMDB.
 */
const PORT = 8798;
const baseURL = `http://localhost:${String(PORT)}`;

export default defineConfig({
  ...baseConfig,
  use: { ...baseConfig.use, baseURL },
  webServer: {
    command: `npm run build:static && wrangler pages dev dist/static --port ${String(PORT)} --ip 127.0.0.1`,
    url: `${baseURL}/data/dataset.json`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: {
      TMDB_ACCESS_TOKEN: '',
      TMDB_API_KEY: '',
    },
  },
});
