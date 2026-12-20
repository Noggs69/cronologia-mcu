import type { z } from 'zod';

/** Almacén observable mínimo, compatible con `useSyncExternalStore`. */
export interface Store<T> {
  get(): T;
  set(next: T | ((previous: T) => T)): void;
  /** Suscribe un oyente y devuelve la función para cancelar la suscripción. */
  subscribe(listener: () => void): () => void;
}

/** Subconjunto de `Storage` que necesita la persistencia; facilita los tests. */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** Crea un almacén en memoria. */
export function createStore<T>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(next) {
      const value = typeof next === 'function' ? (next as (previous: T) => T)(state) : next;
      if (Object.is(value, state)) return;
      state = value;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export interface PersistentStoreOptions<T> {
  /** Clave bajo la que se guarda el valor. */
  key: string;
  /** Esquema con el que se valida lo leído; lo inválido se descarta. */
  schema: z.ZodType<T>;
  /** Valor inicial cuando no hay nada guardado o lo guardado no es válido. */
  fallback: T;
  /** Almacenamiento a usar; `null` desactiva la persistencia. */
  storage: StorageLike | null;
}

/** Lee y valida un valor guardado. Nunca lanza: ante cualquier problema devuelve `fallback`. */
export function readStored<T>(options: PersistentStoreOptions<T>): T {
  const { key, schema, fallback, storage } = options;
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (raw === null) return fallback;
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Crea un almacén que se guarda en `localStorage` (u otro almacenamiento).
 * Tolera datos corruptos, cuota agotada y navegadores que bloquean el acceso.
 */
export function createPersistentStore<T>(options: PersistentStoreOptions<T>): Store<T> {
  const { key, storage } = options;
  const store = createStore(readStored(options));
  return {
    get: store.get,
    subscribe: store.subscribe,
    set(next) {
      store.set(next);
      try {
        storage?.setItem(key, JSON.stringify(store.get()));
      } catch {
        // Sin espacio o con el almacenamiento bloqueado, el estado sigue vivo en memoria.
      }
    },
  };
}

/** Devuelve `localStorage` si está disponible; algunos navegadores lanzan al acceder a él. */
export function browserStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}
