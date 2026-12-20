import type { Dataset, MediaResponse, Title, TitleMedia } from '../../src/types';
import { TtlCache } from './cache';
import { type TmdbClient, TmdbError } from './tmdbClient';

/** Número de peticiones simultáneas a TMDB. */
const CONCURRENCY = 6;

/** Resuelve y cachea las imágenes de los títulos del dataset. */
export interface MediaService {
  /** `true` si hay credenciales de TMDB. */
  readonly configured: boolean;
  /** Medios de todos los títulos. Los que fallan de forma aislada se omiten. */
  getAll(): Promise<MediaResponse>;
  /** Medios de un título, o `null` si TMDB no tiene resultado. */
  getOne(title: Title): Promise<TitleMedia | null>;
}

export interface MediaServiceOptions {
  dataset: Dataset;
  /** `null` cuando el servidor arranca sin credenciales. */
  client: TmdbClient | null;
  cacheTtlMs: number;
  /** Aviso de fallos aislados, para el log. */
  onError?: (title: Title, error: unknown) => void;
}

/** Ejecuta `task` sobre cada elemento con un máximo de tareas simultáneas. */
async function mapWithLimit<T>(
  items: readonly T[],
  limit: number,
  task: (item: T) => Promise<void>,
): Promise<void> {
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const item = items[next];
      next += 1;
      if (item !== undefined) await task(item);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

/** Los errores de credenciales afectan a todas las peticiones: no tiene sentido seguir. */
function isFatal(error: unknown): boolean {
  return error instanceof TmdbError && (error.status === 401 || error.status === 403);
}

/** Crea el servicio de medios. Sin cliente devuelve siempre una respuesta vacía. */
export function createMediaService(options: MediaServiceOptions): MediaService {
  const { dataset, client, onError } = options;
  // `null` se cachea también: significa «TMDB no tiene este título».
  const cache = new TtlCache<{ media: TitleMedia | null }>(options.cacheTtlMs);
  let inFlight: Promise<MediaResponse> | null = null;

  async function getOne(title: Title): Promise<TitleMedia | null> {
    if (!client) return null;
    const cached = cache.get(title.id);
    if (cached) return cached.media;
    const media = await client.resolveMedia(title);
    cache.set(title.id, { media });
    return media;
  }

  async function loadAll(): Promise<MediaResponse> {
    const items: Record<string, TitleMedia> = {};
    let fatal: unknown = null;
    let failures = 0;
    let lastError: unknown = null;
    await mapWithLimit(dataset.titles, CONCURRENCY, async (title) => {
      if (fatal !== null) return;
      try {
        const media = await getOne(title);
        if (media) items[title.id] = media;
      } catch (error) {
        if (isFatal(error)) {
          fatal = error;
          return;
        }
        failures += 1;
        lastError = error;
        onError?.(title, error);
      }
    });
    if (fatal !== null) throw fatal;
    // Si no ha funcionado ni una sola petición, el problema es de TMDB o de la red.
    if (failures > 0 && failures === dataset.titles.length) throw lastError;
    return { configured: true, items };
  }

  return {
    configured: client !== null,
    getOne,
    getAll() {
      if (!client) return Promise.resolve({ configured: false, items: {} });
      // Varias peticiones simultáneas comparten una única ronda de llamadas a TMDB.
      inFlight ??= loadAll().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
  };
}
