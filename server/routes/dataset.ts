import type { FastifyInstance } from 'fastify';
import type { Dataset } from '../../src/types';

interface Deps {
  dataset: Dataset;
}

/** `GET /api/dataset`: el dataset completo, ya validado al arrancar. */
export function registerDatasetRoutes(app: FastifyInstance, { dataset }: Deps): void {
  app.get('/api/dataset', (_request, reply) => {
    reply.header('cache-control', 'public, max-age=300');
    return dataset;
  });
}
