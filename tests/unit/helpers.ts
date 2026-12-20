import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseDataset } from '../../src/data/parseDataset';
import type { Dataset, Title } from '../../src/types';

/** Lee `data/mcu.json` sin validar, para los tests que manipulan el JSON en bruto. */
export function readRawDataset(): unknown {
  return JSON.parse(readFileSync(resolve('data/mcu.json'), 'utf8'));
}

let cached: Dataset | undefined;

/** Dataset real, validado una sola vez por ejecución. */
export function loadRealDataset(): Dataset {
  cached ??= parseDataset(readRawDataset());
  return cached;
}

/** Crea un título mínimo válido para tests de lógica. */
export function makeTitle(overrides: Partial<Title> & Pick<Title, 'id'>): Title {
  return {
    title: overrides.id,
    originalTitle: overrides.id,
    type: 'movie',
    phase: 1,
    status: 'complete',
    releaseDate: '2008-05-02',
    runtimeMinutes: 120,
    episodes: null,
    season: null,
    chronologicalOrder: 1,
    cast: [],
    tmdb: { id: null, mediaType: 'movie' },
    posterUrl: null,
    backdropUrl: null,
    trailerYoutubeId: null,
    officialLinks: [],
    synopsis: 'Sinopsis.',
    plotExplanation: { whatHappens: 'Pasa algo.', roleInSaga: 'Importa.', setsUp: 'Prepara.' },
    ...overrides,
  };
}
