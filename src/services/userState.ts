import { z } from 'zod';
import { EMPTY_FILTERS, type TitleFilters } from '../logic/filtering';
import { EMPTY_GRAPH_FILTERS, type GraphFilters } from '../logic/graph';
import type { OrderMode } from '../logic/sorting';
import { browserStorage, createPersistentStore, createStore, type StorageLike } from './store';

/** Progreso del usuario: ids de los títulos marcados como vistos. */
export interface ProgressState {
  watchedIds: string[];
}

/** Preferencias de visualización. */
export interface PreferencesState {
  orderMode: OrderMode;
  /** Modo sin spoilers: oculta explicaciones de lo que aún no se ha visto. */
  spoilerShield: boolean;
}

export const PROGRESS_KEY = 'cronologia-mcu:progreso:v1';
export const PREFERENCES_KEY = 'cronologia-mcu:preferencias:v2';

const progressSchema: z.ZodType<ProgressState> = z.object({
  watchedIds: z.array(z.string()),
});

const preferencesSchema: z.ZodType<PreferencesState> = z.object({
  orderMode: z.enum(['release', 'chronological']),
  spoilerShield: z.boolean(),
});

/** Crea el almacén de progreso sobre el almacenamiento indicado. */
export function createProgressStore(storage: StorageLike | null) {
  return createPersistentStore<ProgressState>({
    key: PROGRESS_KEY,
    schema: progressSchema,
    fallback: { watchedIds: [] },
    storage,
  });
}

/** Crea el almacén de preferencias sobre el almacenamiento indicado. */
export function createPreferencesStore(storage: StorageLike | null) {
  return createPersistentStore<PreferencesState>({
    key: PREFERENCES_KEY,
    schema: preferencesSchema,
    fallback: { orderMode: 'chronological', spoilerShield: true },
    storage,
  });
}

const storage = browserStorage();

/** Progreso guardado en `localStorage`. */
export const progressStore = createProgressStore(storage);

/** Preferencias guardadas en `localStorage`. */
export const preferencesStore = createPreferencesStore(storage);

/** Filtros de la línea temporal; viven en memoria para sobrevivir a la navegación. */
export const filtersStore = createStore<TitleFilters>(EMPTY_FILTERS);

/** Filtros del mapa de conexiones. */
export const graphFiltersStore = createStore<GraphFilters>(EMPTY_GRAPH_FILTERS);
