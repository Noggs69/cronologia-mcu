import type { Connection, ConnectionType, Dataset, PhaseId, Title } from '../types';
import { sortTitles } from './sorting';

/** Filtros del mapa de conexiones. */
export interface GraphFilters {
  /** Muestra solo los vínculos en los que interviene este personaje. */
  characterId: string | null;
  /** Fases visibles; vacío = todas. */
  phases: PhaseId[];
  /** Tipos de conexión visibles; vacío = todos. */
  types: ConnectionType[];
}

/** Estado inicial del mapa: todo visible. */
export const EMPTY_GRAPH_FILTERS: GraphFilters = { characterId: null, phases: [], types: [] };

/** Posición de un nodo en el lienzo. */
export interface GraphPosition {
  x: number;
  y: number;
}

/** Nodo del grafo: un título y su posición inicial. */
export interface GraphNode {
  title: Title;
  position: GraphPosition;
}

/** Grafo listo para pintar. */
export interface GraphModel {
  nodes: GraphNode[];
  edges: Connection[];
}

/** Etiquetas en español de cada tipo de conexión. */
export const CONNECTION_TYPE_LABELS: Record<ConnectionType, string> = {
  'post-credits': 'Escena poscréditos',
  'returning-character': 'Personaje que reaparece',
  'direct-consequence': 'Consecuencia directa',
  setup: 'Prepara otra historia',
};

/** Orden estable en el que se muestran los tipos de conexión. */
export const CONNECTION_TYPES: readonly ConnectionType[] = [
  'post-credits',
  'direct-consequence',
  'setup',
  'returning-character',
];

/** Separación horizontal entre las columnas de dos fases consecutivas. */
export const COLUMN_WIDTH = 580;
const SUBCOLUMN_WIDTH = 270;
const ROW_HEIGHT = 130;
const STAGGER = 65;

/**
 * Calcula una posición determinista para cada título: una columna por fase,
 * dividida en dos subcolumnas escalonadas, siguiendo el orden de estreno.
 * Se calcula sobre todos los títulos para que filtrar no mueva los nodos.
 */
export function computeLayout(titles: readonly Title[]): Map<string, GraphPosition> {
  const positions = new Map<string, GraphPosition>();
  const indexInPhase = new Map<PhaseId, number>();
  for (const title of sortTitles(titles, 'release')) {
    const index = indexInPhase.get(title.phase) ?? 0;
    indexInPhase.set(title.phase, index + 1);
    const column = index % 2;
    positions.set(title.id, {
      x: (title.phase - 1) * COLUMN_WIDTH + column * SUBCOLUMN_WIDTH,
      y: Math.floor(index / 2) * ROW_HEIGHT + column * STAGGER,
    });
  }
  return positions;
}

/**
 * Selecciona las conexiones que superan los filtros.
 * Una conexión se muestra si sus dos extremos están en fases visibles,
 * su tipo está admitido y, si hay personaje elegido, este interviene en ella.
 */
export function filterConnections(dataset: Dataset, filters: GraphFilters): Connection[] {
  const phaseOf = new Map(dataset.titles.map((title) => [title.id, title.phase]));
  const phaseVisible = (titleId: string): boolean => {
    const phase = phaseOf.get(titleId);
    return phase !== undefined && (filters.phases.length === 0 || filters.phases.includes(phase));
  };
  return dataset.connections.filter(
    (connection) =>
      phaseVisible(connection.source) &&
      phaseVisible(connection.target) &&
      (filters.types.length === 0 || filters.types.includes(connection.type)) &&
      (filters.characterId === null || connection.characterIds.includes(filters.characterId)),
  );
}

/**
 * Construye el grafo visible.
 * Sin personaje elegido se muestran todos los títulos de las fases visibles.
 * Con personaje, solo los títulos donde aparece o que participan en sus conexiones.
 */
export function buildGraph(dataset: Dataset, filters: GraphFilters): GraphModel {
  const layout = computeLayout(dataset.titles);
  const edges = filterConnections(dataset, filters);
  const linked = new Set(edges.flatMap((edge) => [edge.source, edge.target]));
  const { characterId } = filters;

  const nodes = sortTitles(dataset.titles, 'release')
    .filter((title) => {
      if (filters.phases.length > 0 && !filters.phases.includes(title.phase)) return false;
      if (characterId === null) return true;
      return (
        linked.has(title.id) || title.cast.some((member) => member.characterId === characterId)
      );
    })
    .map((title): GraphNode => ({ title, position: layout.get(title.id) ?? { x: 0, y: 0 } }));

  return { nodes, edges };
}

/** Conexiones en las que participa un título, separadas por sentido. */
export interface TitleConnections {
  /** Conexiones que llegan al título: lo que conviene haber visto antes. */
  incoming: Connection[];
  /** Conexiones que salen del título: lo que deja preparado. */
  outgoing: Connection[];
}

/** Devuelve las conexiones entrantes y salientes de un título. */
export function connectionsOf(
  connections: readonly Connection[],
  titleId: string,
): TitleConnections {
  return {
    incoming: connections.filter((connection) => connection.target === titleId),
    outgoing: connections.filter((connection) => connection.source === titleId),
  };
}
