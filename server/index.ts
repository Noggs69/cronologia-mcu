import { existsSync } from 'node:fs';
import { buildApp } from './app';
import { loadConfig } from './config';
import { loadDataset } from './services/datasetLoader';

// Carga `.env` si existe; en producción las variables suelen venir del entorno.
if (existsSync('.env')) process.loadEnvFile('.env');

try {
  const config = loadConfig();
  const dataset = await loadDataset(config.datasetPath);
  const app = await buildApp({ config, dataset, logger: { level: 'info' } });

  if (!config.tmdb) {
    app.log.warn(
      'Sin credenciales de TMDB: la aplicación funciona, pero sin pósters. Consulta el README.',
    );
  }

  await app.listen({ port: config.port, host: config.host });

  const shutdown = (): void => {
    void app.close().then(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch (error) {
  // Un dataset inválido o una configuración errónea deben impedir el arranque.
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
