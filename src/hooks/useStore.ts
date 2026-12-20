import { useSyncExternalStore } from 'react';
import type { Store } from '../services/store';

/** Suscribe un componente a un almacén y devuelve su valor actual. */
export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
