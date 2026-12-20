import { STATIC_ENDPOINTS } from '../src/data/endpoints';
import type { Dataset, MediaResponse } from '../src/types';
import { SECURITY_HEADERS } from './securityHeaders';
import { createMediaService } from './services/mediaService';
import type { TmdbClient } from './services/tmdbClient';

/** Archivos de la versión estática, indexados por su ruta dentro de la carpeta de salida. */
export type StaticFiles = Record<string, string>;

export interface ResolveStaticMediaOptions {
  dataset: Dataset;
  /** `null` cuando se compila sin credenciales de TMDB. */
  client: TmdbClient | null;
  /** Rondas de consulta a TMDB antes de dar un título por fallido. */
  attempts?: number;
}

export interface StaticMedia {
  media: MediaResponse;
  /** Títulos cuya consulta a TMDB ha fallado en todas las rondas. */
  failed: string[];
  /** Títulos para los que TMDB no tiene ninguna obra que coincida. */
  notFound: string[];
}

/**
 * Resuelve las imágenes de todos los títulos una sola vez, al compilar.
 * Repite las consultas que fallan por un error pasajero para que un despliegue
 * no se quede sin pósters por un corte momentáneo.
 * @throws {TmdbError} si TMDB rechaza la credencial o no responde a ninguna petición.
 */
export async function resolveStaticMedia(options: ResolveStaticMediaOptions): Promise<StaticMedia> {
  const { dataset, client, attempts = 3 } = options;
  const failed = new Set<string>();
  const service = createMediaService({
    dataset,
    client,
    // Basta con que la caché dure lo que tarda la compilación.
    cacheTtlMs: 3_600_000,
    onError: (title) => failed.add(title.id),
  });

  let media = await service.getAll();
  for (let attempt = 1; attempt < attempts && failed.size > 0; attempt += 1) {
    failed.clear();
    media = await service.getAll();
  }

  const notFound = media.configured
    ? dataset.titles
        .map((title) => title.id)
        .filter((id) => !(id in media.items) && !failed.has(id))
    : [];
  return { media, failed: [...failed], notFound };
}

/**
 * Archivo `_headers` de Cloudflare Pages: las mismas cabeceras de seguridad que pone
 * Fastify y caché larga para los recursos con huella en el nombre.
 */
export function renderHeadersFile(): string {
  const security = Object.entries(SECURITY_HEADERS).map(([name, value]) => `  ${name}: ${value}`);
  return [
    '/*',
    ...security,
    '',
    '/assets/*',
    '  cache-control: public, max-age=31536000, immutable',
    '',
  ].join('\n');
}

/**
 * Archivos que convierten la compilación del cliente en un sitio estático completo:
 * el dataset y las imágenes que en el resto de despliegues sirve la API.
 */
export function buildStaticFiles(dataset: Dataset, media: MediaResponse): StaticFiles {
  return {
    [STATIC_ENDPOINTS.dataset.slice(1)]: JSON.stringify(dataset),
    [STATIC_ENDPOINTS.media.slice(1)]: JSON.stringify(media),
    _headers: renderHeadersFile(),
  };
}
