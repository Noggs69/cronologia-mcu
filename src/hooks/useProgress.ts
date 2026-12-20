import { useCallback, useMemo } from 'react';
import { toggleWatched } from '../logic/progress';
import { progressStore } from '../services/userState';
import { useStore } from './useStore';

export interface ProgressApi {
  /** Ids de los títulos vistos. */
  watched: ReadonlySet<string>;
  /** Marca o desmarca un título. */
  toggle: (titleId: string) => void;
  /** Borra todo el progreso. */
  reset: () => void;
}

/** Progreso del usuario, guardado en `localStorage`. */
export function useProgress(): ProgressApi {
  const { watchedIds } = useStore(progressStore);
  const watched = useMemo(() => new Set(watchedIds), [watchedIds]);

  const toggle = useCallback((titleId: string) => {
    progressStore.set((previous) => ({
      watchedIds: toggleWatched(previous.watchedIds, titleId),
    }));
  }, []);

  const reset = useCallback(() => {
    progressStore.set({ watchedIds: [] });
  }, []);

  return { watched, toggle, reset };
}
