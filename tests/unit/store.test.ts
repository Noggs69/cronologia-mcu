import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createPersistentStore, createStore, type StorageLike } from '../../src/services/store';
import {
  createPreferencesStore,
  createProgressStore,
  PREFERENCES_KEY,
  PROGRESS_KEY,
} from '../../src/services/userState';

/** Almacenamiento en memoria con la misma interfaz que `localStorage`. */
function memoryStorage(initial: Record<string, string> = {}): StorageLike & {
  data: Map<string, string>;
} {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

describe('createStore', () => {
  it('avisa a los suscriptores solo cuando el valor cambia', () => {
    const store = createStore(1);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.set(2);
    store.set(2);
    store.set((previous) => previous + 1);
    expect(store.get()).toBe(3);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    store.set(10);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe('progreso guardado', () => {
  it('empieza vacío si no hay nada guardado', () => {
    expect(createProgressStore(memoryStorage()).get()).toEqual({ watchedIds: [] });
  });

  it('recupera el progreso guardado', () => {
    const storage = memoryStorage({
      [PROGRESS_KEY]: JSON.stringify({ watchedIds: ['iron-man', 'thor'] }),
    });
    expect(createProgressStore(storage).get().watchedIds).toEqual(['iron-man', 'thor']);
  });

  it('guarda cada cambio', () => {
    const storage = memoryStorage();
    const store = createProgressStore(storage);
    store.set({ watchedIds: ['iron-man'] });
    expect(JSON.parse(storage.data.get(PROGRESS_KEY) ?? 'null')).toEqual({
      watchedIds: ['iron-man'],
    });
    expect(createProgressStore(storage).get().watchedIds).toEqual(['iron-man']);
  });

  it.each([
    ['JSON roto', '{esto no es json'],
    ['forma inesperada', JSON.stringify({ watchedIds: 'iron-man' })],
    ['tipo inesperado', JSON.stringify([1, 2, 3])],
    ['valor nulo', 'null'],
  ])('descarta datos corruptos: %s', (_name, raw) => {
    const store = createProgressStore(memoryStorage({ [PROGRESS_KEY]: raw }));
    expect(store.get()).toEqual({ watchedIds: [] });
  });

  it('funciona en memoria si no hay almacenamiento', () => {
    const store = createProgressStore(null);
    store.set({ watchedIds: ['thor'] });
    expect(store.get().watchedIds).toEqual(['thor']);
  });

  it('no falla si el almacenamiento lanza al leer o al escribir', () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    const store = createProgressStore(broken);
    expect(store.get()).toEqual({ watchedIds: [] });
    expect(() => {
      store.set({ watchedIds: ['thor'] });
    }).not.toThrow();
    expect(store.get().watchedIds).toEqual(['thor']);
  });
});

describe('preferencias guardadas', () => {
  it('usa orden cronológico y el modo sin spoilers por defecto', () => {
    expect(createPreferencesStore(memoryStorage()).get()).toEqual({
      orderMode: 'chronological',
      spoilerShield: true,
    });
  });

  it('ignora un modo de orden desconocido', () => {
    const storage = memoryStorage({
      [PREFERENCES_KEY]: JSON.stringify({ orderMode: 'alfabetico', spoilerShield: true }),
    });
    expect(createPreferencesStore(storage).get().orderMode).toBe('chronological');
  });

  it('recuerda el orden de estreno y el modo sin spoilers', () => {
    const storage = memoryStorage();
    createPreferencesStore(storage).set({ orderMode: 'release', spoilerShield: true });
    expect(createPreferencesStore(storage).get()).toEqual({
      orderMode: 'release',
      spoilerShield: true,
    });
  });
});

describe('createPersistentStore', () => {
  it('valida con el esquema recibido', () => {
    const storage = memoryStorage({ contador: '"siete"' });
    const store = createPersistentStore({
      key: 'contador',
      schema: z.number(),
      fallback: 0,
      storage,
    });
    expect(store.get()).toBe(0);
    store.set(7);
    expect(storage.data.get('contador')).toBe('7');
  });
});
