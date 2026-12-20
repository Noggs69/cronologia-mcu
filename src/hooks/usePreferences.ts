import { useCallback } from 'react';
import type { OrderMode } from '../logic/sorting';
import { preferencesStore } from '../services/userState';
import { useStore } from './useStore';

export interface PreferencesApi {
  orderMode: OrderMode;
  spoilerShield: boolean;
  setOrderMode: (mode: OrderMode) => void;
  setSpoilerShield: (enabled: boolean) => void;
}

/** Preferencias de visualización, guardadas en `localStorage`. */
export function usePreferences(): PreferencesApi {
  const { orderMode, spoilerShield } = useStore(preferencesStore);

  const setOrderMode = useCallback((mode: OrderMode) => {
    preferencesStore.set((previous) => ({ ...previous, orderMode: mode }));
  }, []);

  const setSpoilerShield = useCallback((enabled: boolean) => {
    preferencesStore.set((previous) => ({ ...previous, spoilerShield: enabled }));
  }, []);

  return { orderMode, spoilerShield, setOrderMode, setSpoilerShield };
}
