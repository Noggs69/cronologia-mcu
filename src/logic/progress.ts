import type { Title } from '../types';

/** Resumen de lo visto dentro de un conjunto de títulos. */
export interface ProgressSummary {
  watched: number;
  total: number;
  /** Porcentaje entero de 0 a 100. */
  percent: number;
  minutesWatched: number;
  minutesTotal: number;
}

/** Marca o desmarca un título como visto. No modifica el array original. */
export function toggleWatched(watchedIds: readonly string[], titleId: string): string[] {
  return watchedIds.includes(titleId)
    ? watchedIds.filter((id) => id !== titleId)
    : [...watchedIds, titleId];
}

/** Calcula cuántos títulos y minutos se han visto dentro de `titles`. */
export function computeProgress(
  titles: readonly Title[],
  watchedIds: ReadonlySet<string>,
): ProgressSummary {
  let watched = 0;
  let minutesWatched = 0;
  let minutesTotal = 0;
  for (const title of titles) {
    const minutes = title.runtimeMinutes ?? 0;
    minutesTotal += minutes;
    if (watchedIds.has(title.id)) {
      watched += 1;
      minutesWatched += minutes;
    }
  }
  const total = titles.length;
  const percent = total === 0 ? 0 : Math.round((watched / total) * 100);
  return { watched, total, percent, minutesWatched, minutesTotal };
}

/** Primer título sin ver de una lista ya ordenada, o `null` si se ha visto todo. */
export function nextUnwatched(
  orderedTitles: readonly Title[],
  watchedIds: ReadonlySet<string>,
): Title | null {
  return orderedTitles.find((title) => !watchedIds.has(title.id)) ?? null;
}

/**
 * Elige al azar un título sin ver para el botón «Sorpréndeme».
 * @param random Generador en [0, 1); inyectable para poder probarlo.
 */
export function pickSurprise(
  titles: readonly Title[],
  watchedIds: ReadonlySet<string>,
  random: () => number = Math.random,
): Title | null {
  const pending = titles.filter((title) => !watchedIds.has(title.id));
  if (pending.length === 0) return null;
  const index = Math.min(pending.length - 1, Math.floor(random() * pending.length));
  return pending[index] ?? null;
}

/**
 * Decide si hay que ocultar un texto con destripes.
 * Solo se oculta con el modo sin spoilers activo y mientras falte por ver
 * alguno de los títulos implicados.
 */
export function isSpoilerHidden(
  spoilerShield: boolean,
  watchedIds: ReadonlySet<string>,
  titleIds: readonly string[],
): boolean {
  return spoilerShield && titleIds.some((id) => !watchedIds.has(id));
}
