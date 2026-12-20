import { useMemo } from 'react';
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  type TitleFilters,
  toggleValue,
} from '../logic/filtering';
import { filtersStore } from '../services/userState';
import type { PhaseId, TitleType } from '../types';
import { useStore } from './useStore';

export interface FiltersApi {
  filters: TitleFilters;
  /** `true` si hay algún criterio aplicado. */
  isActive: boolean;
  setQuery: (query: string) => void;
  togglePhase: (phase: PhaseId) => void;
  toggleType: (type: TitleType) => void;
  setCharacter: (characterId: string | null) => void;
  setYear: (year: number | null) => void;
  reset: () => void;
}

const update = (patch: (previous: TitleFilters) => Partial<TitleFilters>): void => {
  filtersStore.set((previous) => ({ ...previous, ...patch(previous) }));
};

const actions = {
  setQuery: (query: string) => {
    update(() => ({ query }));
  },
  togglePhase: (phase: PhaseId) => {
    update((previous) => ({ phases: toggleValue(previous.phases, phase) }));
  },
  toggleType: (type: TitleType) => {
    update((previous) => ({ types: toggleValue(previous.types, type) }));
  },
  setCharacter: (characterId: string | null) => {
    update(() => ({ characterId }));
  },
  setYear: (year: number | null) => {
    update(() => ({ year }));
  },
  reset: () => {
    filtersStore.set(EMPTY_FILTERS);
  },
};

/** Estado y acciones del buscador y los filtros de la línea temporal. */
export function useFilters(): FiltersApi {
  const filters = useStore(filtersStore);
  return useMemo(() => ({ filters, isActive: hasActiveFilters(filters), ...actions }), [filters]);
}
