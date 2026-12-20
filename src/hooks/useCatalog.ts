import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { withMedia } from '../logic/media';
import { indexPrimaryEvents } from '../logic/timeline';
import { fetchDataset, fetchMedia } from '../services/apiClient';
import type { Character, Dataset, TimelineEvent, Title } from '../types';

/** Dataset listo para la interfaz: títulos con sus imágenes e índices de consulta. */
export interface Catalog {
  /** Dataset con `posterUrl` y `backdropUrl` ya aplicados. */
  dataset: Dataset;
  titlesById: ReadonlyMap<string, Title>;
  charactersById: ReadonlyMap<string, Character>;
  /** Hecho que sitúa a cada título en la línea temporal interna. */
  primaryEvents: ReadonlyMap<string, TimelineEvent>;
  /** Ficha de cada título en TMDB, para enlazar la fuente de sus imágenes. */
  tmdbUrls: ReadonlyMap<string, string>;
  /** Fotos del reparto, indexadas por título y nombre del intérprete. */
  castPhotos: ReadonlyMap<string, Readonly<Record<string, string>>>;
}

/** Estado de la carga de imágenes, independiente de la del dataset. */
export interface MediaStatus {
  isLoading: boolean;
  /** `false` si el servidor no tiene credenciales de TMDB; `null` mientras no se sabe. */
  configured: boolean | null;
  error: Error | null;
  retry: () => void;
}

export interface CatalogState {
  catalog: Catalog | null;
  isLoading: boolean;
  error: Error | null;
  retry: () => void;
  media: MediaStatus;
}

/**
 * Carga el dataset y, en paralelo, las imágenes de TMDB.
 * Las imágenes son opcionales: si fallan, el catálogo sigue disponible sin ellas.
 */
export function useCatalog(): CatalogState {
  const datasetQuery = useQuery({
    queryKey: ['dataset'],
    queryFn: ({ signal }) => fetchDataset(signal),
    staleTime: Infinity,
  });
  const mediaQuery = useQuery({
    queryKey: ['media'],
    queryFn: ({ signal }) => fetchMedia(signal),
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });

  const dataset = datasetQuery.data;
  const items = mediaQuery.data?.items;

  const catalog = useMemo((): Catalog | null => {
    if (!dataset) return null;
    const titles = dataset.titles.map((title) => withMedia(title, items?.[title.id]));
    return {
      dataset: { ...dataset, titles },
      titlesById: new Map(titles.map((title) => [title.id, title])),
      charactersById: new Map(dataset.characters.map((character) => [character.id, character])),
      primaryEvents: indexPrimaryEvents(dataset.timelineEvents),
      tmdbUrls: new Map(
        Object.entries(items ?? {}).flatMap(([id, media]): [string, string][] =>
          media.tmdbUrl === null ? [] : [[id, media.tmdbUrl]],
        ),
      ),
      castPhotos: new Map(Object.entries(items ?? {}).map(([id, media]) => [id, media.castPhotos])),
    };
  }, [dataset, items]);

  return {
    catalog,
    isLoading: datasetQuery.isPending,
    error: datasetQuery.error,
    retry: () => void datasetQuery.refetch(),
    media: {
      isLoading: mediaQuery.isPending,
      configured: mediaQuery.data?.configured ?? null,
      error: mediaQuery.error,
      retry: () => void mediaQuery.refetch(),
    },
  };
}
