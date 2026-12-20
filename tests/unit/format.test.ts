import { describe, expect, it } from 'vitest';
import {
  formatEventDate,
  formatMinutes,
  formatReleaseDate,
  formatRuntime,
  formatTitleType,
  formatUniverseYear,
  releaseYear,
} from '../../src/logic/format';
import { withMedia, youtubeEmbedUrl } from '../../src/logic/media';
import { countWords, explanationWordCount, normalizeText } from '../../src/logic/text';
import { makeTitle } from './helpers';

describe('formato', () => {
  it('formatea fechas de estreno en español sin desfase horario', () => {
    expect(formatReleaseDate('2008-05-02')).toBe('2 de mayo de 2008');
    expect(formatReleaseDate('2019-01-01')).toBe('1 de enero de 2019');
  });

  it('extrae el año de estreno', () => {
    expect(releaseYear({ releaseDate: '2012-05-04' })).toBe(2012);
  });

  it('formatea minutos', () => {
    expect(formatMinutes(44)).toBe('44 min');
    expect(formatMinutes(120)).toBe('2 h');
    expect(formatMinutes(181)).toBe('3 h 1 min');
  });

  it('formatea la duración según el tipo', () => {
    expect(formatRuntime({ type: 'movie', runtimeMinutes: 126, episodes: null })).toBe('2 h 6 min');
    expect(formatRuntime({ type: 'series', runtimeMinutes: 350, episodes: 9 })).toBe(
      '9 episodios · aprox. 5 h 50 min',
    );
    expect(formatRuntime({ type: 'series', runtimeMinutes: null, episodes: 8 })).toBe(
      '8 episodios',
    );
    expect(formatRuntime({ type: 'movie', runtimeMinutes: null, episodes: null })).toBeNull();
  });

  it('traduce el tipo de título', () => {
    expect(formatTitleType('movie')).toBe('Película');
    expect(formatTitleType('series')).toBe('Serie');
    expect(formatTitleType('special')).toBe('Especial');
  });

  it('formatea años internos, también antes de Cristo', () => {
    expect(formatUniverseYear(2012)).toBe('2012');
    expect(formatUniverseYear(-1260)).toBe('1260 a. C.');
  });

  it('indica la precisión de la fecha de un hecho', () => {
    expect(formatEventDate({ universeYear: 2012, precision: 'exact' })).toBe('2012');
    expect(formatEventDate({ universeYear: 2011, precision: 'approximate' })).toBe('Hacia 2011');
    expect(formatEventDate({ universeYear: null, precision: 'outside-time' })).toBe(
      'Fuera del tiempo',
    );
  });
});

describe('texto', () => {
  it('normaliza tildes, signos y mayúsculas', () => {
    expect(normalizeText('¿Qué pasaría si...?')).toBe('que pasaria si');
    expect(normalizeText('  Thunderbolts*  ')).toBe('thunderbolts');
    expect(normalizeText("T'Challa")).toBe('t challa');
  });

  it('cuenta palabras', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   ')).toBe(0);
    expect(countWords('uno  dos\ntres')).toBe(3);
    expect(explanationWordCount({ whatHappens: 'a b', roleInSaga: 'c', setsUp: 'd e f' })).toBe(6);
  });
});

describe('medios', () => {
  const media = {
    posterUrl: 'https://image.tmdb.org/t/p/w500/p.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/b.jpg',
    tmdbUrl: 'https://www.themoviedb.org/movie/1',
    castPhotos: {},
  };

  it('deja el título intacto si no hay medios', () => {
    const title = makeTitle({ id: 'a' });
    expect(withMedia(title, undefined)).toBe(title);
  });

  it('añade póster y fondo sin tocar el tráiler del dataset', () => {
    const without = withMedia(makeTitle({ id: 'a', trailerYoutubeId: null }), media);
    expect(without.posterUrl).toBe(media.posterUrl);
    expect(without.backdropUrl).toBe(media.backdropUrl);
    // Sin id propio no hay tráiler: nunca se toma uno de una fuente sin verificar.
    expect(without.trailerYoutubeId).toBeNull();

    const withOwn = withMedia(makeTitle({ id: 'a', trailerYoutubeId: 'eOrNdBpGMv8' }), media);
    expect(withOwn.trailerYoutubeId).toBe('eOrNdBpGMv8');
  });

  it('construye la URL de inserción en youtube-nocookie.com', () => {
    const url = new URL(youtubeEmbedUrl('eOrNdBpGMv8'));
    expect(url.hostname).toBe('www.youtube-nocookie.com');
    expect(url.pathname).toBe('/embed/eOrNdBpGMv8');
    expect(url.searchParams.get('autoplay')).toBe('1');
  });
});
