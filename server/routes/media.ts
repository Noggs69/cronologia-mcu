import type { FastifyInstance } from 'fastify';
import type { ApiErrorBody, Dataset } from '../../src/types';
import type { MediaService } from '../services/mediaService';

interface Deps {
  dataset: Dataset;
  media: MediaService;
}

/**
 * Rutas del proxy de imágenes.
 * - `GET /api/media`: medios de todos los títulos.
 * - `GET /api/media/:titleId`: medios de un título.
 *
 * El navegador nunca habla con la API de TMDB ni ve la credencial;
 * solo recibe URL públicas de su CDN de imágenes.
 */
export function registerMediaRoutes(app: FastifyInstance, { dataset, media }: Deps): void {
  const titles = new Map(dataset.titles.map((title) => [title.id, title]));

  app.get('/api/media', async (_request, reply) => {
    const response = await media.getAll();
    reply.header('cache-control', response.configured ? 'public, max-age=3600' : 'no-store');
    return response;
  });

  app.get<{ Params: { titleId: string } }>('/api/media/:titleId', async (request, reply) => {
    const title = titles.get(request.params.titleId);
    const found = title ? await media.getOne(title) : null;
    if (!found) {
      const body: ApiErrorBody = {
        error: 'not_found',
        message: 'No hay imágenes disponibles para ese título.',
      };
      return reply.code(404).send(body);
    }
    reply.header('cache-control', 'public, max-age=3600');
    return found;
  });
}
