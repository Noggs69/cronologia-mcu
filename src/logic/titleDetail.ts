import type { Character, Connection, Dataset, Phase, TimelineEvent, Title } from '../types';
import { connectionsOf } from './graph';
import { type OrderMode, sortTitles } from './sorting';

/** Conexión acompañada del título que hay al otro extremo. */
export interface LinkedConnection {
  connection: Connection;
  /** El otro título: el origen en las entrantes y el destino en las salientes. */
  other: Title;
}

/** Miembro del reparto con su personaje ya resuelto. */
export interface CastEntry {
  actor: string;
  /** Personaje interpretado; `null` si el dataset no lo reconoce. */
  character: Character | null;
}

/** Todo lo que necesita la ficha de un título. */
export interface TitleDetail {
  title: Title;
  phase: Phase | null;
  cast: CastEntry[];
  /** Hecho que sitúa al título en la línea temporal interna. */
  primaryEvent: TimelineEvent | null;
  /** Hechos internos del título, del más antiguo al más reciente. */
  events: TimelineEvent[];
  /** Vínculos que llegan desde títulos anteriores. */
  incoming: LinkedConnection[];
  /** Vínculos que salen hacia títulos posteriores. */
  outgoing: LinkedConnection[];
  /** Título anterior y siguiente según el orden elegido. */
  previous: Title | null;
  next: Title | null;
  /** Posición (desde 1) dentro del orden elegido y total de títulos. */
  position: number;
  total: number;
}

/**
 * Reúne los datos de la ficha de un título.
 * @returns `null` si no existe ningún título con ese id.
 */
export function buildTitleDetail(
  dataset: Dataset,
  titleId: string,
  mode: OrderMode,
): TitleDetail | null {
  const ordered = sortTitles(dataset.titles, mode);
  const index = ordered.findIndex((candidate) => candidate.id === titleId);
  const title = ordered[index];
  if (!title) return null;

  const byId = new Map(dataset.titles.map((candidate) => [candidate.id, candidate]));
  const link = (connections: readonly Connection[], end: 'source' | 'target'): LinkedConnection[] =>
    connections.flatMap((connection) => {
      const other = byId.get(connection[end]);
      return other ? [{ connection, other }] : [];
    });

  const { incoming, outgoing } = connectionsOf(dataset.connections, titleId);
  const events = dataset.timelineEvents
    .filter((event) => event.titleId === titleId)
    .sort((a, b) => a.order - b.order);

  return {
    title,
    phase: dataset.phases.find((phase) => phase.id === title.phase) ?? null,
    cast: title.cast.map((member) => ({
      actor: member.actor,
      character:
        dataset.characters.find((character) => character.id === member.characterId) ?? null,
    })),
    primaryEvent: events.find((event) => event.isPrimary) ?? null,
    events,
    incoming: link(incoming, 'source'),
    outgoing: link(outgoing, 'target'),
    previous: ordered[index - 1] ?? null,
    next: ordered[index + 1] ?? null,
    position: index + 1,
    total: ordered.length,
  };
}
