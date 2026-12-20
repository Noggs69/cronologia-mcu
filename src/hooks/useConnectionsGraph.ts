import { useCallback, useMemo, useState } from 'react';
import { toggleValue } from '../logic/filtering';
import {
  buildGraph,
  EMPTY_GRAPH_FILTERS,
  type GraphFilters,
  type GraphModel,
} from '../logic/graph';
import {
  describeSelection,
  type GraphCharacterOption,
  type GraphHighlight,
  type GraphSelection,
  highlightFor,
  listGraphCharacters,
  type ResolvedConnection,
  resolveConnections,
  type SelectionDetails,
} from '../logic/graphSelection';
import { graphFiltersStore } from '../services/userState';
import type { ConnectionType, PhaseId } from '../types';
import type { Catalog } from './useCatalog';
import { useStore } from './useStore';

export interface ConnectionsGraphApi {
  filters: GraphFilters;
  /** `true` si hay algún filtro aplicado. */
  isFiltered: boolean;
  /** Grafo visible con los filtros actuales. */
  graph: GraphModel;
  /** Conexiones visibles con sus títulos, para la lista en texto. */
  connections: ResolvedConnection[];
  characterOptions: GraphCharacterOption[];
  /** Selección actual y lo que implica: qué destacar y qué detallar. */
  selection: GraphSelection | null;
  highlight: GraphHighlight | null;
  details: SelectionDetails | null;
  select: (selection: GraphSelection | null) => void;
  setCharacter: (characterId: string | null) => void;
  togglePhase: (phase: PhaseId) => void;
  toggleType: (type: ConnectionType) => void;
  reset: () => void;
}

const EMPTY_GRAPH: GraphModel = { nodes: [], edges: [] };

const filterActions = {
  setCharacter: (characterId: string | null) => {
    graphFiltersStore.set((previous) => ({ ...previous, characterId }));
  },
  togglePhase: (phase: PhaseId) => {
    graphFiltersStore.set((previous) => ({
      ...previous,
      phases: toggleValue(previous.phases, phase),
    }));
  },
  toggleType: (type: ConnectionType) => {
    graphFiltersStore.set((previous) => ({
      ...previous,
      types: toggleValue(previous.types, type),
    }));
  },
  reset: () => {
    graphFiltersStore.set(EMPTY_GRAPH_FILTERS);
  },
};

/** Estado, filtros, selección y modelo del mapa de conexiones. */
export function useConnectionsGraph(catalog: Catalog | null): ConnectionsGraphApi {
  const filters = useStore(graphFiltersStore);
  const [selection, setSelection] = useState<GraphSelection | null>(null);
  const dataset = catalog?.dataset ?? null;

  const graph = useMemo(
    () => (dataset ? buildGraph(dataset, filters) : EMPTY_GRAPH),
    [dataset, filters],
  );
  const connections = useMemo(() => resolveConnections(graph), [graph]);
  const characterOptions = useMemo(() => (dataset ? listGraphCharacters(dataset) : []), [dataset]);
  const highlight = useMemo(() => highlightFor(graph, selection), [graph, selection]);
  const details = useMemo(
    () => (dataset ? describeSelection(dataset, graph, selection) : null),
    [dataset, graph, selection],
  );

  const select = useCallback((next: GraphSelection | null) => {
    setSelection((previous) =>
      previous?.kind === next?.kind && previous?.id === next?.id ? previous : next,
    );
  }, []);

  return {
    filters,
    isFiltered:
      filters.characterId !== null || filters.phases.length > 0 || filters.types.length > 0,
    graph,
    connections,
    characterOptions,
    selection,
    highlight,
    details,
    select,
    ...filterActions,
  };
}
