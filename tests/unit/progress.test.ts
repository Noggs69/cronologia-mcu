import { describe, expect, it } from 'vitest';
import {
  computeProgress,
  isSpoilerHidden,
  nextUnwatched,
  pickSurprise,
  toggleWatched,
} from '../../src/logic/progress';
import { makeTitle } from './helpers';

const titles = [
  makeTitle({ id: 'a', runtimeMinutes: 100 }),
  makeTitle({ id: 'b', runtimeMinutes: 50 }),
  makeTitle({ id: 'c', runtimeMinutes: null }),
  makeTitle({ id: 'd', runtimeMinutes: 150 }),
];

describe('toggleWatched', () => {
  it('marca y desmarca sin mutar', () => {
    const watched = ['a'];
    expect(toggleWatched(watched, 'b')).toEqual(['a', 'b']);
    expect(toggleWatched(watched, 'a')).toEqual([]);
    expect(watched).toEqual(['a']);
  });
});

describe('computeProgress', () => {
  it('cuenta títulos y minutos', () => {
    expect(computeProgress(titles, new Set(['a', 'c']))).toEqual({
      watched: 2,
      total: 4,
      percent: 50,
      minutesWatched: 100,
      minutesTotal: 300,
    });
  });

  it('ignora ids vistos que no están en la lista', () => {
    expect(computeProgress(titles, new Set(['z'])).watched).toBe(0);
  });

  it('no divide entre cero', () => {
    expect(computeProgress([], new Set()).percent).toBe(0);
  });

  it('llega al 100 % cuando se ha visto todo', () => {
    expect(computeProgress(titles, new Set(['a', 'b', 'c', 'd'])).percent).toBe(100);
  });
});

describe('nextUnwatched', () => {
  it('devuelve el primero pendiente respetando el orden recibido', () => {
    expect(nextUnwatched(titles, new Set(['a']))?.id).toBe('b');
    expect(nextUnwatched(titles, new Set(['a', 'b', 'c', 'd']))).toBeNull();
  });
});

describe('pickSurprise', () => {
  it('elige solo entre los no vistos', () => {
    const watched = new Set(['a', 'b']);
    expect(pickSurprise(titles, watched, () => 0)?.id).toBe('c');
    expect(pickSurprise(titles, watched, () => 0.99)?.id).toBe('d');
  });

  it('tolera un generador que devuelve 1', () => {
    expect(pickSurprise(titles, new Set(), () => 1)?.id).toBe('d');
  });

  it('devuelve null si no queda nada por ver', () => {
    expect(pickSurprise(titles, new Set(['a', 'b', 'c', 'd']))).toBeNull();
  });
});

describe('isSpoilerHidden', () => {
  it('no oculta nada con el modo desactivado', () => {
    expect(isSpoilerHidden(false, new Set(), ['a'])).toBe(false);
  });

  it('oculta mientras falte por ver algún título implicado', () => {
    expect(isSpoilerHidden(true, new Set(['a']), ['a', 'b'])).toBe(true);
    expect(isSpoilerHidden(true, new Set(['a', 'b']), ['a', 'b'])).toBe(false);
  });
});
