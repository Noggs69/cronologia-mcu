import { afterEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../server/app';
import { loadConfig, type AppConfig } from '../../server/config';
import { TtlCache } from '../../server/services/cache';
import {
  comparableName,
  createTmdbClient,
  matchCastPhotos,
  pickPosterPath,
} from '../../server/services/tmdbClient';
import { buildStaticFiles, resolveStaticMedia } from '../../server/staticExport';
import { STATIC_ENDPOINTS } from '../../src/data/endpoints';
import { parseDataset, parseMediaResponse } from '../../src/data/parseDataset';
import type { Dataset } from '../../src/types';
import { loadRealDataset } from './helpers';

const SECRET = 'clave-secreta-de-prueba';

/**
 * Dataset reducido a tres títulos para no lanzar decenas de peticiones simuladas.
 * A «Echo» se le quita el id de TMDB para ejercitar la búsqueda por título y año.
 */
function smallDataset(): Dataset {
  const full = loadRealDataset();
  const ids = new Set(['iron-man', 'wandavision', 'echo']);
  return {
    ...full,
    titles: full.titles
      .filter((title) => ids.has(title.id))
      .map((title) =>
        title.id === 'echo' ? { ...title, tmdb: { ...title.tmdb, id: null } } : title,
      ),
  };
}

function config(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    port: 0,
    host: '127.0.0.1',
    tmdb: null,
    tmdbLanguage: 'es-ES',
    mediaCacheTtlMs: 60_000,
    datasetPath: 'data/mcu.json',
    // Carpeta inexistente: los tests no dependen de que haya un build del cliente.
    staticDir: 'dist/no-existe',
    ...overrides,
  };
}

interface FakeCall {
  url: URL;
  authorization: string | null;
}

/** Simula la API de TMDB y registra cada llamada recibida. */
function fakeTmdb(respond: (url: URL) => { status: number; body: unknown }) {
  const calls: FakeCall[] = [];
  const fetchImpl: typeof fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    calls.push({ url, authorization: new Headers(init?.headers).get('authorization') });
    const { status, body } = respond(url);
    return Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
      }),
    );
  };
  return { fetchImpl, calls };
}

/** Respuestas correctas para los tres títulos del dataset reducido. */
function happyTmdb(url: URL): { status: number; body: unknown } {
  const path = url.pathname;
  if (path === '/3/movie/1726') {
    return {
      status: 200,
      body: {
        id: 1726,
        original_title: 'Iron Man',
        release_date: '2008-04-30',
        poster_path: '/ironman-poster.jpg',
        backdrop_path: '/ironman-backdrop.jpg',
      },
    };
  }
  if (path === '/3/tv/85271') {
    return {
      status: 200,
      body: {
        id: 85271,
        original_name: 'WandaVision',
        first_air_date: '2021-01-15',
        poster_path: '/wanda-poster.jpg',
        backdrop_path: null,
      },
    };
  }
  if (path === '/3/search/tv') {
    return {
      status: 200,
      body: {
        results: [
          { id: 999, original_name: 'Echo Chamber', first_air_date: '2019-01-01' },
          { id: 122226, original_name: 'Echo', first_air_date: '2024-01-09' },
        ],
      },
    };
  }
  if (path === '/3/tv/122226') {
    return {
      status: 200,
      body: { id: 122226, original_name: 'Echo', poster_path: '/echo-poster.jpg' },
    };
  }
  if (path === '/3/movie/1726/credits') {
    return {
      status: 200,
      body: {
        cast: [
          { name: 'Robert Downey Jr.', profile_path: '/rdj.jpg' },
          { name: 'Gwyneth Paltrow', profile_path: null },
          { name: 'Persona ajena', profile_path: '/otra.jpg' },
        ],
      },
    };
  }
  return { status: 404, body: { status_message: 'not found' } };
}

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('API sin credenciales de TMDB', () => {
  it('informa de su estado', async () => {
    app = await buildApp({ config: config(), dataset: smallDataset() });
    const response = await app.inject({ method: 'GET', url: '/api/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'ok',
      tmdbConfigured: false,
      datasetVersion: '1.0.0',
      titles: 3,
    });
  });

  it('sirve el dataset completo', async () => {
    const dataset = loadRealDataset();
    app = await buildApp({ config: config(), dataset });
    const response = await app.inject({ method: 'GET', url: '/api/dataset' });
    expect(response.statusCode).toBe(200);
    expect(response.json<Dataset>().titles).toHaveLength(dataset.titles.length);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });

  it('responde sin imágenes en lugar de fallar', async () => {
    app = await buildApp({ config: config(), dataset: smallDataset() });
    const response = await app.inject({ method: 'GET', url: '/api/media' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ configured: false, items: {} });
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('devuelve 404 en JSON para rutas desconocidas', async () => {
    app = await buildApp({ config: config(), dataset: smallDataset() });
    const response = await app.inject({ method: 'GET', url: '/api/nada' });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ error: 'not_found' });
  });
});

describe('proxy de TMDB', () => {
  it('resuelve pósters y fondos, y valida con el esquema del cliente', async () => {
    const tmdb = fakeTmdb(happyTmdb);
    app = await buildApp({
      config: config({ tmdb: { apiKey: SECRET } }),
      dataset: smallDataset(),
      fetchImpl: tmdb.fetchImpl,
    });
    const response = await app.inject({ method: 'GET', url: '/api/media' });
    expect(response.statusCode).toBe(200);

    const media = parseMediaResponse(response.json());
    expect(media.configured).toBe(true);
    expect(media.items['iron-man']).toEqual({
      posterUrl: 'https://image.tmdb.org/t/p/w500/ironman-poster.jpg',
      backdropUrl: 'https://image.tmdb.org/t/p/w1280/ironman-backdrop.jpg',
      tmdbUrl: 'https://www.themoviedb.org/movie/1726',
      castPhotos: {
        'Robert Downey Jr.': 'https://image.tmdb.org/t/p/w185/rdj.jpg',
      },
    });
    // Los tráilers salen solo del dataset: el servidor no pide vídeos a TMDB.
    expect(tmdb.calls.every((call) => !call.url.searchParams.has('append_to_response'))).toBe(true);
    expect(media.items.wandavision?.backdropUrl).toBeNull();
  });

  it('busca por título y año cuando el dataset no trae id de TMDB', async () => {
    const tmdb = fakeTmdb(happyTmdb);
    app = await buildApp({
      config: config({ tmdb: { apiKey: SECRET } }),
      dataset: smallDataset(),
      fetchImpl: tmdb.fetchImpl,
    });
    const media = parseMediaResponse(
      (await app.inject({ method: 'GET', url: '/api/media' })).json(),
    );
    expect(media.items.echo?.tmdbUrl).toBe('https://www.themoviedb.org/tv/122226');

    const search = tmdb.calls.find((call) => call.url.pathname === '/3/search/tv');
    expect(search?.url.searchParams.get('query')).toBe('Echo');
    expect(search?.url.searchParams.get('first_air_date_year')).toBe('2024');
  });

  it('descarta un id que apunta a otra obra y recurre a la búsqueda', async () => {
    const tmdb = fakeTmdb((url) => {
      if (url.pathname === '/3/movie/1726') {
        return { status: 200, body: { id: 1726, original_title: 'Otra película distinta' } };
      }
      if (url.pathname === '/3/search/movie') {
        return { status: 200, body: { results: [{ id: 4242, original_title: 'Iron Man' }] } };
      }
      if (url.pathname === '/3/movie/4242') {
        return {
          status: 200,
          body: { id: 4242, original_title: 'Iron Man', poster_path: '/bueno.jpg' },
        };
      }
      return { status: 404, body: {} };
    });
    const dataset = smallDataset();
    app = await buildApp({
      config: config({ tmdb: { apiKey: SECRET } }),
      dataset: { ...dataset, titles: dataset.titles.filter((title) => title.id === 'iron-man') },
      fetchImpl: tmdb.fetchImpl,
    });
    const response = await app.inject({ method: 'GET', url: '/api/media/iron-man' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      posterUrl: 'https://image.tmdb.org/t/p/w500/bueno.jpg',
      tmdbUrl: 'https://www.themoviedb.org/movie/4242',
    });
  });

  it('nunca expone la credencial al navegador', async () => {
    const tmdb = fakeTmdb(happyTmdb);
    app = await buildApp({
      config: config({ tmdb: { apiKey: SECRET } }),
      dataset: smallDataset(),
      fetchImpl: tmdb.fetchImpl,
    });
    const response = await app.inject({ method: 'GET', url: '/api/media' });
    expect(tmdb.calls.every((call) => call.url.searchParams.get('api_key') === SECRET)).toBe(true);
    expect(response.body).not.toContain(SECRET);
    expect(JSON.stringify(response.headers)).not.toContain(SECRET);
  });

  it('envía el token v4 en la cabecera y no en la URL', async () => {
    const tmdb = fakeTmdb(happyTmdb);
    app = await buildApp({
      config: config({ tmdb: { accessToken: SECRET } }),
      dataset: smallDataset(),
      fetchImpl: tmdb.fetchImpl,
    });
    await app.inject({ method: 'GET', url: '/api/media' });
    expect(tmdb.calls.length).toBeGreaterThan(0);
    for (const call of tmdb.calls) {
      expect(call.authorization).toBe(`Bearer ${SECRET}`);
      expect(call.url.toString()).not.toContain(SECRET);
    }
  });

  it('cachea las respuestas y no repite llamadas', async () => {
    const tmdb = fakeTmdb(happyTmdb);
    app = await buildApp({
      config: config({ tmdb: { apiKey: SECRET } }),
      dataset: smallDataset(),
      fetchImpl: tmdb.fetchImpl,
    });
    await app.inject({ method: 'GET', url: '/api/media' });
    const afterFirst = tmdb.calls.length;
    expect(afterFirst).toBeGreaterThan(0);
    await app.inject({ method: 'GET', url: '/api/media' });
    await app.inject({ method: 'GET', url: '/api/media/iron-man' });
    expect(tmdb.calls.length).toBe(afterFirst);
  });

  it('traduce credenciales rechazadas a un 502 sin filtrar detalles', async () => {
    const tmdb = fakeTmdb(() => ({ status: 401, body: { status_message: 'Invalid API key' } }));
    app = await buildApp({
      config: config({ tmdb: { apiKey: SECRET } }),
      dataset: smallDataset(),
      fetchImpl: tmdb.fetchImpl,
    });
    const response = await app.inject({ method: 'GET', url: '/api/media' });
    expect(response.statusCode).toBe(502);
    expect(response.json()).toMatchObject({ error: 'tmdb_unauthorized' });
    expect(response.body).not.toContain(SECRET);
  });

  it('responde 502 si TMDB no contesta a ninguna petición', async () => {
    const fetchImpl: typeof fetch = () =>
      Promise.reject(new Error(`connect ECONNREFUSED ?api_key=${SECRET}`));
    app = await buildApp({
      config: config({ tmdb: { apiKey: SECRET } }),
      dataset: smallDataset(),
      fetchImpl,
    });
    const response = await app.inject({ method: 'GET', url: '/api/media' });
    expect(response.statusCode).toBe(502);
    expect(response.json()).toMatchObject({ error: 'tmdb_unavailable' });
    expect(response.body).not.toContain(SECRET);
  });

  it('omite los títulos que fallan de forma aislada', async () => {
    const tmdb = fakeTmdb((url) =>
      url.pathname === '/3/tv/85271' ? { status: 500, body: {} } : happyTmdb(url),
    );
    app = await buildApp({
      config: config({ tmdb: { apiKey: SECRET } }),
      dataset: smallDataset(),
      fetchImpl: tmdb.fetchImpl,
    });
    const media = parseMediaResponse(
      (await app.inject({ method: 'GET', url: '/api/media' })).json(),
    );
    expect(Object.keys(media.items).sort()).toEqual(['echo', 'iron-man']);
  });

  it('devuelve 404 para un título desconocido', async () => {
    const tmdb = fakeTmdb(happyTmdb);
    app = await buildApp({
      config: config({ tmdb: { apiKey: SECRET } }),
      dataset: smallDataset(),
      fetchImpl: tmdb.fetchImpl,
    });
    const response = await app.inject({ method: 'GET', url: '/api/media/no-existe' });
    expect(response.statusCode).toBe(404);
    expect(tmdb.calls).toHaveLength(0);
  });
});

describe('versión estática (Cloudflare Pages)', () => {
  function client(fetchImpl: typeof fetch) {
    return createTmdbClient({ credentials: { accessToken: SECRET }, language: 'es-ES', fetchImpl });
  }

  it('genera dataset, imágenes y cabeceras que el cliente sabe leer', async () => {
    const tmdb = fakeTmdb(happyTmdb);
    const resolved = await resolveStaticMedia({
      dataset: smallDataset(),
      client: client(tmdb.fetchImpl),
    });
    expect(resolved.failed).toEqual([]);
    expect(resolved.notFound).toEqual([]);

    const dataset = loadRealDataset();
    const files = buildStaticFiles(dataset, resolved.media);
    expect(Object.keys(files).sort()).toEqual(['_headers', 'data/dataset.json', 'data/media.json']);

    const datasetFile: unknown = JSON.parse(files[STATIC_ENDPOINTS.dataset.slice(1)] ?? '');
    expect(parseDataset(datasetFile).titles).toHaveLength(dataset.titles.length);
    const mediaFile: unknown = JSON.parse(files[STATIC_ENDPOINTS.media.slice(1)] ?? '');
    const media = parseMediaResponse(mediaFile);
    expect(media.configured).toBe(true);
    expect(media.items['iron-man']?.posterUrl).toBe(
      'https://image.tmdb.org/t/p/w500/ironman-poster.jpg',
    );

    expect(files._headers).toContain("content-security-policy: default-src 'self'");
    expect(files._headers).toContain('x-content-type-options: nosniff');
    expect(files._headers).toContain('/assets/*');
    // La credencial se usa al compilar, pero no puede quedar en nada de lo que se publica.
    expect(Object.values(files).join('\n')).not.toContain(SECRET);
  });

  it('repite las consultas que fallan por un error pasajero', async () => {
    let wandaCalls = 0;
    const tmdb = fakeTmdb((url) => {
      if (url.pathname === '/3/tv/85271') {
        wandaCalls += 1;
        if (wandaCalls === 1) return { status: 500, body: {} };
      }
      return happyTmdb(url);
    });
    const resolved = await resolveStaticMedia({
      dataset: smallDataset(),
      client: client(tmdb.fetchImpl),
    });
    expect(wandaCalls).toBe(2);
    expect(resolved.failed).toEqual([]);
    expect(Object.keys(resolved.media.items).sort()).toEqual(['echo', 'iron-man', 'wandavision']);
  });

  it('señala los títulos que siguen fallando y los que TMDB no conoce', async () => {
    const tmdb = fakeTmdb((url) => {
      if (url.pathname === '/3/tv/85271') return { status: 500, body: {} };
      if (url.pathname === '/3/search/tv') return { status: 200, body: { results: [] } };
      return happyTmdb(url);
    });
    const resolved = await resolveStaticMedia({
      dataset: smallDataset(),
      client: client(tmdb.fetchImpl),
      attempts: 2,
    });
    expect(resolved.failed).toEqual(['wandavision']);
    expect(resolved.notFound).toEqual(['echo']);
    expect(Object.keys(resolved.media.items)).toEqual(['iron-man']);
  });

  it('sin credenciales genera un sitio sin imágenes en lugar de fallar', async () => {
    const resolved = await resolveStaticMedia({ dataset: smallDataset(), client: null });
    expect(resolved).toEqual({
      media: { configured: false, items: {} },
      failed: [],
      notFound: [],
    });
  });
});

describe('utilidades del servidor', () => {
  it('usa el póster de la temporada cuando la ficha es de una temporada concreta', () => {
    const details = {
      poster_path: '/serie.jpg',
      seasons: [
        { season_number: 1, poster_path: '/temporada-1.jpg' },
        { season_number: 2, poster_path: '/temporada-2.jpg' },
        { season_number: 3, poster_path: null },
      ],
    };
    expect(pickPosterPath(details, 2)).toBe('/temporada-2.jpg');
    // Sin temporada, sin póster propio o sin lista de temporadas: el de la serie.
    expect(pickPosterPath(details, null)).toBe('/serie.jpg');
    expect(pickPosterPath(details, 3)).toBe('/serie.jpg');
    expect(pickPosterPath(details, 9)).toBe('/serie.jpg');
    expect(pickPosterPath({ poster_path: '/pelicula.jpg' }, null)).toBe('/pelicula.jpg');
    expect(pickPosterPath({}, 1)).toBeNull();
  });

  it('compara títulos ignorando signos y artículos iniciales', () => {
    expect(comparableName('The Avengers')).toBe(comparableName('Avengers'));
    expect(comparableName('Thunderbolts*')).toBe('thunderbolts');
    expect(comparableName('What If...?')).toBe('what if');
    expect(comparableName("Marvel's The Avengers")).not.toBe(comparableName('Iron Man'));
  });

  it('empareja las fotos del reparto solo cuando el nombre coincide', () => {
    expect(
      matchCastPhotos(
        ['Robert Downey Jr.', 'Gwyneth Paltrow'],
        [
          { name: 'Robert Downey Jr.', profile_path: '/rdj.jpg' },
          { name: 'Gwyneth Paltrow', profile_path: null },
          { name: 'Persona ajena', profile_path: '/otra.jpg' },
        ],
      ),
    ).toEqual({
      'Robert Downey Jr.': 'https://image.tmdb.org/t/p/w185/rdj.jpg',
    });
  });

  it('caduca las entradas de la caché', () => {
    let now = 1000;
    const cache = new TtlCache<string>(500, () => now);
    cache.set('a', 'valor');
    expect(cache.get('a')).toBe('valor');
    now = 1499;
    expect(cache.has('a')).toBe(true);
    now = 1500;
    expect(cache.get('a')).toBeUndefined();
  });

  it('lee la configuración y trata las credenciales vacías como ausentes', () => {
    expect(loadConfig({ TMDB_API_KEY: '', TMDB_ACCESS_TOKEN: '  ' }).tmdb).toBeNull();
    expect(loadConfig({ TMDB_API_KEY: 'abc' }).tmdb).toEqual({ apiKey: 'abc' });
    expect(loadConfig({ TMDB_API_KEY: 'abc', TMDB_ACCESS_TOKEN: 'tok' }).tmdb).toEqual({
      accessToken: 'tok',
    });
    expect(loadConfig({}).port).toBe(8787);
    expect(loadConfig({ PORT: '3000', MEDIA_CACHE_TTL_HOURS: '2' })).toMatchObject({
      port: 3000,
      mediaCacheTtlMs: 7_200_000,
    });
    expect(() => loadConfig({ PORT: 'abc' })).toThrow();
  });
});
