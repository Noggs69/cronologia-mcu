import type { FastifyInstance } from 'fastify';
import type { Dataset } from '../../src/types';
import type { MediaService } from '../services/mediaService';

interface Deps {
  dataset: Dataset;
  media: MediaService;
}

/** `GET /api/health`: estado del servidor, útil para sondas de despliegue. */
export function registerHealthRoutes(app: FastifyInstance, { dataset, media }: Deps): void {
  app.get('/api/health', () => ({
    status: 'ok',
    tmdbConfigured: media.configured,
    datasetVersion: dataset.version,
    titles: dataset.titles.length,
  }));
}
