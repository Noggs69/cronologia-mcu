import type { Title } from '../types';

/** Criterio de ordenación de la línea temporal. */
export type OrderMode = 'release' | 'chronological';

/**
 * Ordena títulos sin modificar el array original.
 * - `release`: por fecha de estreno; a igual fecha, por orden cronológico interno.
 * - `chronological`: por posición en la línea temporal del universo.
 */
export function sortTitles(titles: readonly Title[], mode: OrderMode): Title[] {
  const sorted = [...titles];
  if (mode === 'chronological') {
    return sorted.sort((a, b) => a.chronologicalOrder - b.chronologicalOrder);
  }
  return sorted.sort(
    (a, b) =>
      a.releaseDate.localeCompare(b.releaseDate) || a.chronologicalOrder - b.chronologicalOrder,
  );
}
