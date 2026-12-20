import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import type { ApiErrorBody, Dataset } from '../src/types';
import type { AppConfig } from './config';
import { registerDatasetRoutes } from './routes/dataset';
import { registerHealthRoutes } from './routes/health';
import { registerMediaRoutes } from './routes/media';
import { SECURITY_HEADERS } from './securityHeaders';
import { createMediaService } from './services/mediaService';
import { createTmdbClient, TmdbError } from './services/tmdbClient';

export interface BuildAppOptions {
  config: AppConfig;
  dataset: Dataset;
  /** `fetch` inyectable para probar el proxy sin red. */
  fetchImpl?: typeof fetch;
  logger?: FastifyServerOptions['logger'];
}

function errorBody(error: string, message: string): ApiErrorBody {
  return { error, message };
}

/** Traduce un fallo de TMDB a una respuesta que no revele detalles internos. */
function tmdbFailure(error: TmdbError): { status: number; body: ApiErrorBody } {
  if (error.status === 401 || error.status === 403) {
    return {
      status: 502,
      body: errorBody('tmdb_unauthorized', 'TMDB ha rechazado las credenciales del servidor.'),
    };
  }
  if (error.status === 429) {
    return {
      status: 503,
      body: errorBody('tmdb_rate_limited', 'TMDB está limitando las peticiones. Inténtalo luego.'),
    };
  }
  return {
    status: 502,
    body: errorBody('tmdb_unavailable', 'No se han podido obtener las imágenes de TMDB.'),
  };
}

/**
 * Construye la aplicación Fastify sin ponerla a escuchar, de modo que
 * los tests puedan usar `app.inject()`.
 */
export async function buildApp(options: BuildAppOptions): Promise<FastifyInstance> {
  const { config, dataset } = options;
  const app = Fastify({ logger: options.logger ?? false });

  const client = config.tmdb
    ? createTmdbClient({
        credentials: config.tmdb,
        language: config.tmdbLanguage,
        ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
      })
    : null;
  const media = createMediaService({
    dataset,
    client,
    cacheTtlMs: config.mediaCacheTtlMs,
    onError: (title, error) => {
      app.log.warn({ titleId: title.id, err: error }, 'No se pudieron resolver los medios');
    },
  });

  app.addHook('onSend', async (_request, reply) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) reply.header(name, value);
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof TmdbError) {
      const failure = tmdbFailure(error);
      request.log.warn({ status: error.status }, 'Fallo de TMDB');
      return reply.code(failure.status).send(failure.body);
    }
    const status =
      typeof error === 'object' && error !== null && 'statusCode' in error
        ? Number(error.statusCode)
        : 500;
    if (status >= 400 && status < 500) {
      return reply.code(status).send(errorBody('bad_request', 'La petición no es válida.'));
    }
    request.log.error({ err: error }, 'Error no controlado');
    return reply.code(500).send(errorBody('internal_error', 'Error interno del servidor.'));
  });

  registerHealthRoutes(app, { dataset, media });
  registerDatasetRoutes(app, { dataset });
  registerMediaRoutes(app, { dataset, media });

  const staticRoot = resolve(config.staticDir);
  const hasClient = existsSync(resolve(staticRoot, 'index.html'));
  if (hasClient) {
    await app.register(fastifyStatic, { root: staticRoot, wildcard: false });
  }

  app.setNotFoundHandler((request, reply) => {
    const isApi = request.url.startsWith('/api/') || request.url === '/api';
    if (isApi || !hasClient || request.method !== 'GET') {
      return reply.code(404).send(errorBody('not_found', 'El recurso solicitado no existe.'));
    }
    // Cualquier otra ruta es de la aplicación de una sola página.
    return reply.sendFile('index.html');
  });

  return app;
}
