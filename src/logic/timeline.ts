import type { Dataset, Phase, TimelineEvent, Title } from '../types';
import { formatEventDate, formatReleaseDate } from './format';
import { isSpoilerHidden } from './progress';
import { type OrderMode, sortTitles } from './sorting';

/** Etapa de la línea temporal interna, usada para agrupar el orden cronológico. */
export interface UniverseEra {
  id: string;
  name: string;
  /** Rango legible, por ejemplo «2008 – 2012». */
  range: string;
  description: string;
  /** Primer año incluido; `null` si no tiene límite inferior. */
  from: number | null;
  /** Último año incluido; `null` si no tiene límite superior. */
  to: number | null;
}

/** Etapas en las que se divide el orden cronológico. La última recoge lo ajeno al tiempo. */
export const UNIVERSE_ERAS: readonly UniverseEra[] = [
  {
    id: 'origins',
    name: 'Antes de Iron Man',
    range: 'Hasta 2007',
    description:
      'Milenios de historia oculta: espías de Wakanda, un supersoldado perdido en el hielo y una piloto que vuelve del espacio.',
    from: null,
    to: 2007,
  },
  {
    id: 'heroes',
    name: 'Nace la era de los héroes',
    range: '2008 – 2012',
    description:
      'Los primeros héroes se dan a conocer y terminan peleando juntos en las calles de Nueva York.',
    from: 2008,
    to: 2012,
  },
  {
    id: 'fracture',
    name: 'Expansión y fractura',
    range: '2013 – 2017',
    description:
      'Cae S.H.I.E.L.D., el universo crece hacia el espacio y la magia, y los Vengadores se rompen por dentro.',
    from: 2013,
    to: 2017,
  },
  {
    id: 'blip',
    name: 'El Chasquido y el Lapso',
    range: '2018 – 2023',
    description:
      'Thanos borra a media población y pasan cinco años hasta que los supervivientes consiguen revertirlo.',
    from: 2018,
    to: 2023,
  },
  {
    id: 'aftermath',
    name: 'Un mundo que se recompone',
    range: '2024 – 2025',
    description:
      'Sin Tony ni Steve, surgen relevos y duelos sin resolver mientras aparecen las primeras grietas del multiverso.',
    from: 2024,
    to: 2025,
  },
  {
    id: 'convergence',
    name: 'Hacia la convergencia',
    range: 'Desde 2026',
    description:
      'Variantes, nuevos equipos y poderes políticos en disputa preparan el choque entre universos.',
    from: 2026,
    to: null,
  },
  {
    id: 'outside',
    name: 'Fuera de la Sagrada Línea Temporal',
    range: 'Otros universos',
    description:
      'Historias que ocurren en otras Tierras o al margen del tiempo y que no encajan en un año concreto.',
    from: null,
    to: null,
  },
];

const OUTSIDE_ERA_ID = 'outside';

/** Sección de la línea temporal: una fase (orden de estreno) o una etapa (orden cronológico). */
export interface TimelineSection {
  id: string;
  kind: 'phase' | 'era';
  /** Índice de color, de 1 a 7, enlazado con las variables CSS `--accent-N`. */
  accent: number;
  name: string;
  /** Línea secundaria: años y saga, o rango interno. */
  caption: string;
  description: string;
  /** Títulos visibles tras aplicar filtros, ya ordenados. */
  titles: Title[];
  /** Total de títulos de la sección antes de filtrar. */
  totalTitles: number;
  /** Hechos internos de la etapa; vacío en las secciones por fase. */
  events: TimelineEvent[];
}

const SAGA_LABELS: Record<Phase['saga'], string> = {
  infinity: 'Saga del Infinito',
  multiverse: 'Saga del Multiverso',
};

/** «2008 – 2012 · Saga del Infinito». */
export function phaseCaption(phase: Phase): string {
  const end = phase.endYear === null ? 'en curso' : String(phase.endYear);
  return `${String(phase.startYear)} – ${end} · ${SAGA_LABELS[phase.saga]}`;
}

/** Devuelve, para cada título, el hecho que lo sitúa en la línea temporal interna. */
export function indexPrimaryEvents(events: readonly TimelineEvent[]): Map<string, TimelineEvent> {
  const index = new Map<string, TimelineEvent>();
  for (const event of events) {
    if (event.isPrimary) index.set(event.titleId, event);
  }
  return index;
}

/** Etapa a la que pertenece un hecho según su año interno. */
export function eraForEvent(event: Pick<TimelineEvent, 'universeYear' | 'precision'>): string {
  const year = event.universeYear;
  if (year === null || event.precision === 'outside-time') return OUTSIDE_ERA_ID;
  const era = UNIVERSE_ERAS.find(
    (candidate) =>
      candidate.id !== OUTSIDE_ERA_ID &&
      (candidate.from === null || year >= candidate.from) &&
      (candidate.to === null || year <= candidate.to),
  );
  return era?.id ?? OUTSIDE_ERA_ID;
}

function groupBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const id = key(item);
    const group = groups.get(id);
    if (group) group.push(item);
    else groups.set(id, [item]);
  }
  return groups;
}

/**
 * Construye las secciones de la línea temporal.
 *
 * @param dataset Dataset completo, del que salen fases, hechos y totales.
 * @param visibleTitles Títulos que han superado los filtros activos.
 * @param mode `release` agrupa por fase; `chronological`, por etapa interna.
 * @returns Secciones en orden, sin las que quedan vacías tras filtrar.
 */
export function buildTimelineSections(
  dataset: Dataset,
  visibleTitles: readonly Title[],
  mode: OrderMode,
): TimelineSection[] {
  const sorted = sortTitles(visibleTitles, mode);

  if (mode === 'release') {
    const visible = groupBy(sorted, (title) => String(title.phase));
    const totals = groupBy(dataset.titles, (title) => String(title.phase));
    return [...dataset.phases]
      .sort((a, b) => a.id - b.id)
      .map((phase): TimelineSection => ({
        id: `fase-${String(phase.id)}`,
        kind: 'phase',
        accent: phase.id,
        name: phase.name,
        caption: phaseCaption(phase),
        description: phase.description,
        titles: visible.get(String(phase.id)) ?? [],
        totalTitles: totals.get(String(phase.id))?.length ?? 0,
        events: [],
      }))
      .filter((section) => section.titles.length > 0);
  }

  const primary = indexPrimaryEvents(dataset.timelineEvents);
  const eraOfTitle = (title: Title): string => {
    const event = primary.get(title.id);
    return event ? eraForEvent(event) : OUTSIDE_ERA_ID;
  };
  const visible = groupBy(sorted, eraOfTitle);
  const totals = groupBy(dataset.titles, eraOfTitle);
  const visibleIds = new Set(sorted.map((title) => title.id));
  const events = groupBy(
    [...dataset.timelineEvents]
      .filter((event) => visibleIds.has(event.titleId))
      .sort((a, b) => a.order - b.order),
    eraForEvent,
  );

  return UNIVERSE_ERAS.map((era, index): TimelineSection => ({
    id: `etapa-${era.id}`,
    kind: 'era',
    accent: index + 1,
    name: era.name,
    caption: era.range,
    description: era.description,
    titles: visible.get(era.id) ?? [],
    totalTitles: totals.get(era.id)?.length ?? 0,
    events: events.get(era.id) ?? [],
  })).filter((section) => section.titles.length > 0);
}

/**
 * Indica si algún título de la sección sigue sin verse.
 * Mira el dataset completo, no solo lo que dejan pasar los filtros.
 */
export function sectionHasUnwatched(
  section: Pick<TimelineSection, 'id' | 'kind'>,
  dataset: Dataset,
  watchedIds: ReadonlySet<string>,
): boolean {
  const primary = indexPrimaryEvents(dataset.timelineEvents);
  return dataset.titles.some((title) => {
    if (watchedIds.has(title.id)) return false;
    if (section.kind === 'phase') return section.id === `fase-${String(title.phase)}`;
    const event = primary.get(title.id);
    const eraId = event ? eraForEvent(event) : OUTSIDE_ERA_ID;
    return section.id === `etapa-${eraId}`;
  });
}

/**
 * Quita de una sección el nombre y el resumen que adelantan la trama.
 * El rango de años o el número de fase se mantienen para poder orientarse.
 */
export function concealTimelineSection(section: TimelineSection): TimelineSection {
  return {
    ...section,
    name: section.kind === 'era' ? section.caption : section.name,
    description:
      section.kind === 'era'
        ? 'El resumen de esta etapa aparece cuando hayas visto sus títulos.'
        : 'El resumen de esta fase aparece cuando hayas visto sus títulos.',
  };
}

/** Fecha que muestra la tarjeta de un título según el orden elegido. */
export interface TitleDateLabel {
  /** Qué representa la fecha; se lee antes que ella en los lectores de pantalla. */
  prefix: string;
  label: string;
}

/**
 * En orden de estreno devuelve la fecha de estreno; en orden cronológico,
 * el momento de la ficción en el que transcurre el título.
 */
export function titleDateLabel(
  title: Title,
  mode: OrderMode,
  primaryEvents: ReadonlyMap<string, TimelineEvent>,
): TitleDateLabel {
  const event = primaryEvents.get(title.id);
  if (mode === 'chronological' && event) {
    return { prefix: 'Transcurre', label: formatEventDate(event) };
  }
  return { prefix: 'Estreno', label: formatReleaseDate(title.releaseDate) };
}

/** Hechos de una etapa, separados entre los que se pueden mostrar y los ocultos. */
export interface EraEventsView {
  visible: { event: TimelineEvent; titleName: string }[];
  /** Hechos ocultos por pertenecer a títulos sin ver con el modo sin spoilers activo. */
  hiddenCount: number;
}

/** Prepara los hechos de una etapa respetando el modo sin spoilers. */
export function splitEraEvents(
  events: readonly TimelineEvent[],
  titlesById: ReadonlyMap<string, Title>,
  spoilerShield: boolean,
  watchedIds: ReadonlySet<string>,
): EraEventsView {
  const visible: EraEventsView['visible'] = [];
  let hiddenCount = 0;
  for (const event of events) {
    if (isSpoilerHidden(spoilerShield, watchedIds, [event.titleId])) {
      hiddenCount += 1;
    } else {
      visible.push({ event, titleName: titlesById.get(event.titleId)?.title ?? event.titleId });
    }
  }
  return { visible, hiddenCount };
}
