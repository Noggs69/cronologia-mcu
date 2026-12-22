import { useMemo } from 'react';
import {
  type CharacterOption,
  filterTitles,
  listCharacterOptions,
  listReleaseYears,
  type TitleFilters,
} from '../logic/filtering';
import { computeProgress, nextUnwatched, type ProgressSummary } from '../logic/progress';
import { type OrderMode, sortTitles } from '../logic/sorting';
import {
  buildTimelineSections,
  concealTimelineSection,
  type EraEventsView,
  sectionHasUnwatched,
  splitEraEvents,
  type TimelineSection,
  titleDateLabel,
  type TitleDateLabel,
} from '../logic/timeline';
import type { Title } from '../types';
import type { Catalog } from './useCatalog';

/** Sección lista para pintar, con su progreso y las fechas de cada tarjeta. */
export interface TimelineSectionModel {
  section: TimelineSection;
  /** Progreso sobre los títulos visibles de la sección. */
  progress: ProgressSummary;
  /** Hechos internos de la etapa; `null` en las secciones por fase. */
  events: EraEventsView | null;
  cards: { title: Title; date: TitleDateLabel }[];
}

export interface TimelineView {
  sections: TimelineSectionModel[];
  /** Número de títulos que superan los filtros, y total. */
  visibleCount: number;
  totalCount: number;
  /** Progreso global, sin tener en cuenta los filtros. */
  summary: ProgressSummary;
  /** Primer título sin ver en el orden activo. */
  nextTitle: Title | null;
  /** Opciones para los desplegables de filtros. */
  characterOptions: CharacterOption[];
  years: number[];
}

export interface TimelineParams {
  catalog: Catalog | null;
  filters: TitleFilters;
  orderMode: OrderMode;
  watched: ReadonlySet<string>;
  spoilerShield: boolean;
}

const EMPTY_VIEW: TimelineView = {
  sections: [],
  visibleCount: 0,
  totalCount: 0,
  summary: { watched: 0, total: 0, percent: 0, minutesWatched: 0, minutesTotal: 0 },
  nextTitle: null,
  characterOptions: [],
  years: [],
};

/**
 * Calcula todo lo que muestra la línea temporal a partir del catálogo,
 * los filtros, el orden elegido y el progreso del usuario.
 */
export function useTimeline({
  catalog,
  filters,
  orderMode,
  watched,
  spoilerShield,
}: TimelineParams): TimelineView {
  const options = useMemo(
    () =>
      catalog
        ? {
            characterOptions: listCharacterOptions(
              catalog.dataset.titles,
              catalog.dataset.characters,
            ),
            years: listReleaseYears(catalog.dataset.titles),
          }
        : null,
    [catalog],
  );

  return useMemo(() => {
    if (!catalog || !options) return EMPTY_VIEW;
    const { dataset, charactersById, primaryEvents, titlesById } = catalog;
    const visible = filterTitles(dataset.titles, filters, charactersById);

    const sections = buildTimelineSections(dataset, visible, orderMode).map(
      (section): TimelineSectionModel => {
        const hideSpoilers = spoilerShield && sectionHasUnwatched(section, dataset, watched);
        return {
          section: hideSpoilers ? concealTimelineSection(section) : section,
          progress: computeProgress(section.titles, watched),
          events:
            section.kind === 'era'
              ? splitEraEvents(section.events, titlesById, spoilerShield, watched)
              : null,
          cards: section.titles.map((title) => ({
            title,
            date: titleDateLabel(title, orderMode, primaryEvents),
          })),
        };
      },
    );

    return {
      sections,
      visibleCount: visible.length,
      totalCount: dataset.titles.length,
      summary: computeProgress(dataset.titles, watched),
      nextTitle: nextUnwatched(sortTitles(dataset.titles, orderMode), watched),
      ...options,
    };
  }, [catalog, options, filters, orderMode, watched, spoilerShield]);
}
