import type { Character, Connection, Dataset, Title } from '../types';
import { characterLabel } from './filtering';
import { connectionsOf, type GraphModel } from './graph';
import type { LinkedConnection } from './titleDetail';

/** Elemento seleccionado en el mapa: un título o una conexión. */
export type GraphSelection = { kind: 'title'; id: string } | { kind: 'connection'; id: string };

/** Conexión con los títulos de sus dos extremos ya resueltos. */
export interface ResolvedConnection {
  connection: Connection;
  source: Title;
  target: Title;
}

/** Datos que muestra el panel lateral para la selección actual. */
export type SelectionDetails =
  | { kind: 'title'; title: Title; incoming: LinkedConnection[]; outgoing: LinkedConnection[] }
  | ({ kind: 'connection'; characters: Character[] } & ResolvedConnection);

/** Ids que deben destacarse en el mapa; el resto se atenúa. */
export interface GraphHighlight {
  titleIds: ReadonlySet<string>;
  connectionIds: ReadonlySet<string>;
}

/** Resuelve los títulos de cada conexión visible, descartando las que apunten a títulos ocultos. */
export function resolveConnections(graph: GraphModel): ResolvedConnection[] {
  const byId = new Map(graph.nodes.map((node) => [node.title.id, node.title]));
  return graph.edges.flatMap((connection) => {
    const source = byId.get(connection.source);
    const target = byId.get(connection.target);
    return source && target ? [{ connection, source, target }] : [];
  });
}

/**
 * Calcula qué nodos y aristas destacar para una selección.
 * Un título destaca sus conexiones y vecinos; una conexión, sus dos extremos.
 * @returns `null` si no hay selección o ya no es visible con los filtros actuales.
 */
export function highlightFor(
  graph: GraphModel,
  selection: GraphSelection | null,
): GraphHighlight | null {
  if (!selection) return null;
  if (selection.kind === 'connection') {
    const edge = graph.edges.find((candidate) => candidate.id === selection.id);
    if (!edge) return null;
    return { titleIds: new Set([edge.source, edge.target]), connectionIds: new Set([edge.id]) };
  }
  if (!graph.nodes.some((node) => node.title.id === selection.id)) return null;
  const { incoming, outgoing } = connectionsOf(graph.edges, selection.id);
  const edges = [...incoming, ...outgoing];
  return {
    titleIds: new Set([selection.id, ...edges.flatMap((edge) => [edge.source, edge.target])]),
    connectionIds: new Set(edges.map((edge) => edge.id)),
  };
}

/**
 * Reúne los datos del panel de detalle para la selección actual.
 * @returns `null` si no hay selección o ya no es visible con los filtros actuales.
 */
export function describeSelection(
  dataset: Dataset,
  graph: GraphModel,
  selection: GraphSelection | null,
): SelectionDetails | null {
  if (!selection) return null;
  const byId = new Map(graph.nodes.map((node) => [node.title.id, node.title]));

  if (selection.kind === 'connection') {
    const resolved = resolveConnections(graph).find(
      (candidate) => candidate.connection.id === selection.id,
    );
    if (!resolved) return null;
    const characters = resolved.connection.characterIds.flatMap((id) => {
      const character = dataset.characters.find((candidate) => candidate.id === id);
      return character ? [character] : [];
    });
    return { kind: 'connection', ...resolved, characters };
  }

  const title = byId.get(selection.id);
  if (!title) return null;
  const { incoming, outgoing } = connectionsOf(graph.edges, title.id);
  const link = (connections: readonly Connection[], end: 'source' | 'target'): LinkedConnection[] =>
    connections.flatMap((connection) => {
      const other = byId.get(connection[end]);
      return other ? [{ connection, other }] : [];
    });
  return {
    kind: 'title',
    title,
    incoming: link(incoming, 'source'),
    outgoing: link(outgoing, 'target'),
  };
}

/** Personaje ofrecido en el filtro del mapa, con el número de conexiones en las que interviene. */
export interface GraphCharacterOption {
  id: string;
  label: string;
  connections: number;
}

/** Personajes que intervienen en alguna conexión, de más a menos conexiones. */
export function listGraphCharacters(dataset: Dataset): GraphCharacterOption[] {
  const counts = new Map<string, number>();
  for (const connection of dataset.connections) {
    for (const id of connection.characterIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return dataset.characters
    .flatMap((character) => {
      const connections = counts.get(character.id) ?? 0;
      return connections > 0
        ? [{ id: character.id, label: characterLabel(character), connections }]
        : [];
    })
    .sort((a, b) => b.connections - a.connections || a.label.localeCompare(b.label, 'es'));
}
