import { z } from 'zod';
import type { Title, TitleMedia } from '../../src/types';
import type { TmdbCredentials } from '../config';

const API_BASE = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p';
const POSTER_SIZE = 'w500';
const BACKDROP_SIZE = 'w1280';
const PROFILE_SIZE = 'w185';
const REQUEST_TIMEOUT_MS = 8000;

/** Fallo al hablar con TMDB. `status` es el código HTTP, o 0 si no hubo respuesta. */
export class TmdbError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'TmdbError';
  }
}

const detailsSchema = z.object({
  id: z.number(),
  original_title: z.string().optional(),
  original_name: z.string().optional(),
  release_date: z.string().nullish(),
  first_air_date: z.string().nullish(),
  poster_path: z.string().nullish(),
  backdrop_path: z.string().nullish(),
  /** Solo en series: TMDB incluye el póster de cada temporada. */
  seasons: z
    .array(z.object({ season_number: z.number(), poster_path: z.string().nullish() }))
    .optional(),
});

const searchSchema = z.object({
  results: z.array(
    z.object({
      id: z.number(),
      original_title: z.string().optional(),
      original_name: z.string().optional(),
      release_date: z.string().nullish(),
      first_air_date: z.string().nullish(),
    }),
  ),
});

const creditsSchema = z.object({
  cast: z.array(
    z.object({
      name: z.string(),
      profile_path: z.string().nullish(),
    }),
  ),
});

type TmdbCredits = z.infer<typeof creditsSchema>;

type TmdbDetails = z.infer<typeof detailsSchema>;
type TmdbSearchResult = z.infer<typeof searchSchema>['results'][number];

/** Cliente mínimo de TMDB: resuelve las imágenes de un título. */
export interface TmdbClient {
  /**
   * Busca el título en TMDB y devuelve sus imágenes.
   * @returns `null` si TMDB no tiene un resultado que coincida.
   * @throws {TmdbError} ante errores de red, de credenciales o del servicio.
   */
  resolveMedia(title: Title): Promise<TitleMedia | null>;
}

export interface TmdbClientOptions {
  credentials: TmdbCredentials;
  /** Idioma preferido para los pósters, por ejemplo `es-ES`. */
  language: string;
  /** `fetch` inyectable para los tests. */
  fetchImpl?: typeof fetch;
}

/** Normaliza un título para compararlo: sin tildes, signos ni artículos iniciales. */
export function comparableName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^(?:(?:marvel s|marvel studios|the) )+/, '');
}

function originalName(item: Pick<TmdbDetails, 'original_title' | 'original_name'>): string {
  return item.original_title ?? item.original_name ?? '';
}

function sameName(item: Pick<TmdbDetails, 'original_title' | 'original_name'>, title: Title) {
  return comparableName(originalName(item)) === comparableName(title.originalTitle);
}

function yearOf(item: Pick<TmdbSearchResult, 'release_date' | 'first_air_date'>): number | null {
  const date = item.release_date ?? item.first_air_date;
  return date ? Number(date.slice(0, 4)) : null;
}

/** En una temporada posterior a la primera, el año de estreno no coincide con el de la serie. */
function isLaterSeason(title: Title): boolean {
  return title.season !== null && title.season > 1;
}

/**
 * Ruta del póster de un título. Las fichas que corresponden a una temporada concreta
 * usan el póster de esa temporada, para que dos temporadas no compartan carátula.
 */
export function pickPosterPath(
  details: Pick<TmdbDetails, 'poster_path' | 'seasons'>,
  season: number | null,
): string | null {
  const seasonPoster =
    season === null
      ? null
      : details.seasons?.find((item) => item.season_number === season)?.poster_path;
  return seasonPoster ?? details.poster_path ?? null;
}

/**
 * Empareja el reparto del dataset con las fotos de TMDB.
 * Solo se acepta una coincidencia de nombre: no se inventa una foto de otra persona.
 */
export function matchCastPhotos(
  actors: readonly string[],
  credits: readonly { name: string; profile_path?: string | null }[],
): Record<string, string> {
  const photos = new Map<string, string>();
  for (const credit of credits) {
    if (!credit.profile_path) continue;
    const key = comparableName(credit.name);
    if (key !== '' && !photos.has(key)) {
      photos.set(key, `${IMAGE_BASE}/${PROFILE_SIZE}${credit.profile_path}`);
    }
  }
  const matched: Record<string, string> = {};
  for (const actor of actors) {
    const url = photos.get(comparableName(actor));
    if (url) matched[actor] = url;
  }
  return matched;
}

/** Crea un cliente de TMDB. La credencial nunca sale de este módulo. */
export function createTmdbClient(options: TmdbClientOptions): TmdbClient {
  const { credentials, language } = options;
  const fetchImpl = options.fetchImpl ?? fetch;

  async function request<T>(
    path: string,
    params: Record<string, string>,
    schema: z.ZodType<T>,
  ): Promise<T | null> {
    const url = new URL(`${API_BASE}${path}`);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    const headers: Record<string, string> = { accept: 'application/json' };
    if (credentials.accessToken !== undefined) {
      headers.authorization = `Bearer ${credentials.accessToken}`;
    } else if (credentials.apiKey !== undefined) {
      url.searchParams.set('api_key', credentials.apiKey);
    }

    let response: Response;
    try {
      response = await fetchImpl(url, { headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch {
      // No se propaga el error original: su mensaje puede incluir la URL con la clave.
      throw new TmdbError(0, 'No se pudo contactar con TMDB');
    }
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new TmdbError(response.status, `TMDB respondió ${String(response.status)}`);
    }
    const parsed = schema.safeParse(await response.json());
    if (!parsed.success) throw new TmdbError(502, 'TMDB devolvió un formato inesperado');
    return parsed.data;
  }

  function fetchDetails(title: Title, id: number): Promise<TmdbDetails | null> {
    return request(`/${title.tmdb.mediaType}/${String(id)}`, { language }, detailsSchema);
  }

  async function search(title: Title): Promise<number | null> {
    const year = title.releaseDate.slice(0, 4);
    const params: Record<string, string> = { query: title.originalTitle, language };
    if (!isLaterSeason(title)) {
      params[title.tmdb.mediaType === 'movie' ? 'year' : 'first_air_date_year'] = year;
    }
    const found = await request(`/search/${title.tmdb.mediaType}`, params, searchSchema);
    const results = found?.results ?? [];
    const byName = results.find((result) => sameName(result, title));
    if (byName) return byName.id;
    if (isLaterSeason(title)) return null;
    return results.find((result) => yearOf(result) === Number(year))?.id ?? null;
  }

  async function fetchCredits(title: Title, id: number): Promise<TmdbCredits['cast']> {
    if (title.tmdb.mediaType === 'tv' && title.season !== null) {
      const season = await request(
        `/tv/${String(id)}/season/${String(title.season)}/credits`,
        { language },
        creditsSchema,
      );
      if (season) return season.cast;
    }
    const credits = await request(
      `/${title.tmdb.mediaType}/${String(id)}/credits`,
      { language },
      creditsSchema,
    );
    if ((credits?.cast.length ?? 0) > 0) return credits?.cast ?? [];
    // Algunas series de animación no publican `/credits` y sí el reparto acumulado.
    if (title.tmdb.mediaType === 'tv') {
      const aggregated = await request(
        `/tv/${String(id)}/aggregate_credits`,
        { language },
        creditsSchema,
      );
      return aggregated?.cast ?? [];
    }
    return [];
  }

  return {
    async resolveMedia(title) {
      let details = title.tmdb.id === null ? null : await fetchDetails(title, title.tmdb.id);
      // Un id equivocado en el dataset no debe acabar mostrando el póster de otra obra.
      if (details && !sameName(details, title)) details = null;
      if (!details) {
        const id = await search(title);
        details = id === null ? null : await fetchDetails(title, id);
      }
      if (!details) return null;

      const posterPath = pickPosterPath(details, title.season);
      let castPhotos: Record<string, string> = {};
      try {
        const credits = await fetchCredits(title, details.id);
        castPhotos = matchCastPhotos(
          title.cast.map((member) => member.actor),
          credits,
        );
      } catch (error) {
        // Un fallo al pedir el reparto no debe dejar el título sin póster.
        if (error instanceof TmdbError && (error.status === 401 || error.status === 403)) {
          throw error;
        }
      }
      return {
        posterUrl: posterPath ? `${IMAGE_BASE}/${POSTER_SIZE}${posterPath}` : null,
        backdropUrl: details.backdrop_path
          ? `${IMAGE_BASE}/${BACKDROP_SIZE}${details.backdrop_path}`
          : null,
        tmdbUrl: `https://www.themoviedb.org/${title.tmdb.mediaType}/${String(details.id)}`,
        castPhotos,
      };
    },
  };
}
