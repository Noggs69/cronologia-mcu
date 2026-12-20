import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DataValidationError, parseDataset } from '../../src/data/parseDataset';
import { releaseYear } from '../../src/logic/format';
import { explanationWordCount } from '../../src/logic/text';
import { loadRealDataset, readRawDataset } from './helpers';

/** Copia profunda editable del JSON en bruto. */
function rawCopy(): Record<string, Record<string, unknown>[]> {
  return structuredClone(readRawDataset()) as Record<string, Record<string, unknown>[]>;
}

describe('data/mcu.json', () => {
  const dataset = loadRealDataset();

  it('supera la validación de Zod', () => {
    expect(() => parseDataset(readRawDataset())).not.toThrow();
  });

  it('define las seis fases en orden y sin huecos', () => {
    expect(dataset.phases.map((phase) => phase.id)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const phase of dataset.phases) {
      expect(phase.description.length).toBeGreaterThan(80);
    }
  });

  it('incluye películas, series y especiales', () => {
    const types = new Set(dataset.titles.map((title) => title.type));
    expect(types).toEqual(new Set(['movie', 'series', 'special']));
    expect(dataset.titles.filter((title) => title.type === 'movie').length).toBeGreaterThanOrEqual(
      37,
    );
  });

  it('explica cada película completa en 150-250 palabras', () => {
    const movies = dataset.titles.filter(
      (title) => title.type === 'movie' && title.status === 'complete',
    );
    expect(movies.length).toBeGreaterThan(0);
    for (const movie of movies) {
      const explanation = movie.plotExplanation;
      expect(explanation, movie.id).not.toBeNull();
      if (!explanation) continue;
      const words = explanationWordCount(explanation);
      expect(words, `${movie.id} tiene ${String(words)} palabras`).toBeGreaterThanOrEqual(150);
      expect(words, `${movie.id} tiene ${String(words)} palabras`).toBeLessThanOrEqual(250);
    }
  });

  it('explica cada serie o especial completo en 60-250 palabras', () => {
    const others = dataset.titles.filter(
      (title) => title.type !== 'movie' && title.status === 'complete',
    );
    for (const title of others) {
      if (!title.plotExplanation) throw new Error(`${title.id} no tiene explicación`);
      const words = explanationWordCount(title.plotExplanation);
      expect(words, title.id).toBeGreaterThanOrEqual(60);
      expect(words, title.id).toBeLessThanOrEqual(250);
    }
  });

  it('no reutiliza el mismo texto en dos fichas', () => {
    const synopses = dataset.titles.map((title) => title.synopsis);
    expect(new Set(synopses).size).toBe(synopses.length);
    const explanations = dataset.titles.flatMap((title) =>
      title.plotExplanation ? [title.plotExplanation.whatHappens] : [],
    );
    expect(new Set(explanations).size).toBe(explanations.length);
  });

  it('numera el orden cronológico de 1 a N sin saltos', () => {
    const orders = dataset.titles.map((title) => title.chronologicalOrder).sort((a, b) => a - b);
    expect(orders).toEqual(dataset.titles.map((_, index) => index + 1));
  });

  it('no almacena URL de imágenes: se resuelven en ejecución desde TMDB', () => {
    for (const title of dataset.titles) {
      expect(title.posterUrl, title.id).toBeNull();
      expect(title.backdropUrl, title.id).toBeNull();
    }
  });

  it('no contiene imágenes ni vídeos en el repositorio', () => {
    const media = /\.(jpe?g|png|webp|gif|avif|mp4|webm|mov)$/i;
    const files = ['data', 'src', 'public'].flatMap((directory) => {
      try {
        return readdirSync(directory, { recursive: true, encoding: 'utf8' });
      } catch {
        return [];
      }
    });
    expect(files.filter((file) => media.test(file))).toEqual([]);
  });

  it('enlaza solo fichas oficiales de marvel.com por https', () => {
    for (const title of dataset.titles) {
      for (const link of title.officialLinks) {
        expect(new URL(link.url).protocol).toBe('https:');
        if (link.kind === 'marvel') expect(new URL(link.url).hostname).toBe('www.marvel.com');
      }
    }
  });

  it('conecta títulos en el sentido del estreno', () => {
    const titles = new Map(dataset.titles.map((title) => [title.id, title]));
    for (const connection of dataset.connections) {
      const source = titles.get(connection.source);
      const target = titles.get(connection.target);
      if (!source || !target) throw new Error(`Conexión rota: ${connection.id}`);
      expect(
        source.releaseDate <= target.releaseDate,
        `${connection.id} va hacia atrás en el estreno`,
      ).toBe(true);
    }
  });

  it('sitúa cada estreno dentro de los años de su fase', () => {
    const phases = new Map(dataset.phases.map((phase) => [phase.id, phase]));
    for (const title of dataset.titles) {
      const phase = phases.get(title.phase);
      if (!phase) throw new Error(`Fase inexistente en ${title.id}`);
      expect(releaseYear(title)).toBeGreaterThanOrEqual(phase.startYear);
    }
  });

  it('ordena los hechos internos por año cuando tienen fecha', () => {
    const dated = [...dataset.timelineEvents]
      .sort((a, b) => a.order - b.order)
      .flatMap((event) => (event.universeYear === null ? [] : [event.universeYear]));
    expect(dated).toEqual([...dated].sort((a, b) => a - b));
  });
});

describe('validación en tiempo de ejecución', () => {
  it('rechaza un título sin campos obligatorios', () => {
    const raw = rawCopy();
    delete raw.titles?.[0]?.synopsis;
    expect(() => parseDataset(raw)).toThrow(DataValidationError);
  });

  it('rechaza campos desconocidos', () => {
    const raw = rawCopy();
    const first = raw.titles?.[0];
    if (first) first.rating = 5;
    expect(() => parseDataset(raw)).toThrow(DataValidationError);
  });

  it('rechaza una conexión hacia un título inexistente', () => {
    const raw = rawCopy();
    const first = raw.connections?.[0];
    if (first) first.target = 'no-existe';
    expect(() => parseDataset(raw)).toThrow(/Título desconocido: no-existe/);
  });

  it('rechaza un reparto con un personaje inexistente', () => {
    const raw = rawCopy();
    const first = raw.titles?.[0];
    if (first) first.cast = [{ actor: 'Alguien', characterId: 'nadie' }];
    expect(() => parseDataset(raw)).toThrow(/Personaje desconocido: nadie/);
  });

  it('rechaza identificadores duplicados', () => {
    const raw = rawCopy();
    const first = raw.titles?.[0];
    if (first) raw.titles?.push(structuredClone(first));
    expect(() => parseDataset(raw)).toThrow(/Valor duplicado/);
  });

  it('rechaza un id de YouTube mal formado', () => {
    const raw = rawCopy();
    const first = raw.titles?.[0];
    if (first) first.trailerYoutubeId = 'https://youtu.be/abc';
    expect(() => parseDataset(raw)).toThrow(DataValidationError);
  });

  it('exige explicación en las fichas completas', () => {
    const raw = rawCopy();
    const first = raw.titles?.[0];
    if (first) first.plotExplanation = null;
    expect(() => parseDataset(raw)).toThrow(/no tiene explicación/);
  });

  it('exige un único hecho principal por título', () => {
    const raw = rawCopy();
    const primary = raw.timelineEvents?.find((event) => event.isPrimary === true);
    if (primary) primary.isPrimary = false;
    expect(() => parseDataset(raw)).toThrow(/exactamente un hecho principal/);
  });

  it('rechaza valores que no son un objeto', () => {
    expect(() => parseDataset(null)).toThrow(DataValidationError);
    expect(() => parseDataset('mcu')).toThrow(DataValidationError);
  });
});
