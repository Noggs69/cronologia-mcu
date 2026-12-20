import { describe, expect, it } from 'vitest';
import {
  characterLabel,
  EMPTY_FILTERS,
  filterTitles,
  hasActiveFilters,
  listCharacterOptions,
  listReleaseYears,
  toggleValue,
  type TitleFilters,
} from '../../src/logic/filtering';
import { loadRealDataset } from './helpers';

const dataset = loadRealDataset();
const characters = new Map(dataset.characters.map((character) => [character.id, character]));

function ids(filters: Partial<TitleFilters>): string[] {
  return filterTitles(dataset.titles, { ...EMPTY_FILTERS, ...filters }, characters).map(
    (title) => title.id,
  );
}

describe('filterTitles', () => {
  it('devuelve todo cuando no hay filtros', () => {
    expect(ids({})).toHaveLength(dataset.titles.length);
  });

  it('busca por título ignorando mayúsculas y tildes', () => {
    expect(ids({ query: 'ERA DE ULTRON' })).toEqual(['avengers-age-of-ultron']);
    expect(ids({ query: 'que pasaria' })).toEqual(['what-if-t1', 'what-if-t2', 'what-if-t3']);
  });

  it('busca también por título original', () => {
    expect(ids({ query: 'winter soldier' })).toContain('captain-america-the-winter-soldier');
    expect(ids({ query: 'winter soldier' })).toContain('the-falcon-and-the-winter-soldier');
  });

  it('busca por intérprete y por alias del personaje', () => {
    expect(ids({ query: 'florence pugh' })).toEqual(
      expect.arrayContaining(['black-widow', 'hawkeye', 'thunderbolts']),
    );
    expect(ids({ query: 'kingpin' })).toEqual(
      expect.arrayContaining(['hawkeye', 'echo', 'daredevil-born-again-t1']),
    );
  });

  it('exige todas las palabras de la búsqueda', () => {
    expect(ids({ query: 'thor ragnarok' })).toEqual(['thor-ragnarok']);
    expect(ids({ query: 'thor inexistente' })).toEqual([]);
  });

  it('filtra por fase', () => {
    const result = ids({ phases: [1] });
    expect(result).toHaveLength(6);
    expect(result).toContain('the-avengers');
  });

  it('filtra por tipo', () => {
    const specials = ids({ types: ['special'] });
    expect(specials).toEqual(
      expect.arrayContaining(['werewolf-by-night', 'guardians-holiday-special']),
    );
    expect(ids({ types: ['movie', 'series', 'special'] })).toHaveLength(dataset.titles.length);
  });

  it('filtra por personaje del reparto', () => {
    const result = ids({ characterId: 'scott-lang' });
    expect(result).toEqual(
      expect.arrayContaining(['ant-man', 'captain-america-civil-war', 'avengers-endgame']),
    );
    expect(result).not.toContain('iron-man');
  });

  it('filtra por año de estreno', () => {
    expect(ids({ year: 2008 })).toEqual(['iron-man', 'the-incredible-hulk']);
    expect(ids({ year: 2020 })).toEqual([]);
  });

  it('combina los filtros con «y»', () => {
    expect(ids({ phases: [3], characterId: 'thor', types: ['movie'] })).toEqual([
      'thor-ragnarok',
      'avengers-infinity-war',
      'avengers-endgame',
    ]);
  });
});

describe('utilidades de filtros', () => {
  it('detecta si hay filtros activos', () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, query: '   ' })).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, query: 'thor' })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, year: 2012 })).toBe(true);
  });

  it('alterna valores sin mutar', () => {
    const original = [1, 2];
    expect(toggleValue(original, 3)).toEqual([1, 2, 3]);
    expect(toggleValue(original, 2)).toEqual([1]);
    expect(original).toEqual([1, 2]);
  });

  it('ofrece como filtro solo personajes recurrentes, de más a menos apariciones', () => {
    const options = listCharacterOptions(dataset.titles, dataset.characters);
    expect(options.length).toBeGreaterThan(20);
    expect(options.every((option) => option.appearances >= 2)).toBe(true);
    const appearances = options.map((option) => option.appearances);
    expect(appearances).toEqual([...appearances].sort((a, b) => b - a));
    expect(options.slice(0, 5).map((option) => option.character.id)).toContain('tony-stark');
  });

  it('lista los años con estrenos', () => {
    const years = listReleaseYears(dataset.titles);
    expect(years[0]).toBe(2008);
    expect(years).not.toContain(2020);
    expect(years).toEqual([...years].sort((a, b) => a - b));
  });

  it('formatea el nombre de un personaje', () => {
    expect(characterLabel({ id: 'a', name: 'Tony Stark', alias: 'Iron Man' })).toBe(
      'Tony Stark (Iron Man)',
    );
    expect(characterLabel({ id: 'b', name: 'Pepper Potts', alias: null })).toBe('Pepper Potts');
  });
});
