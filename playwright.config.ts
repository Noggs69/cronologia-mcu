import { defineConfig, devices } from '@playwright/test';

/**
 * Las pruebas de interfaz corren contra la compilación de producción servida por
 * Fastify, en un puerto propio para no chocar con `npm run dev`.
 * Las credenciales de TMDB se vacían a propósito: las pruebas no dependen de la red.
 */
const PORT = 8799;
const baseURL = `http://localhost:${String(PORT)}`;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    locale: 'es-ES',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'movil', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run build && npm start',
    url: `${baseURL}/api/health`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: {
      PORT: String(PORT),
      HOST: '127.0.0.1',
      TMDB_ACCESS_TOKEN: '',
      TMDB_API_KEY: '',
    },
  },
});
