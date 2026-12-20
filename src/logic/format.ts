import type { TimelineEvent, Title, TitleType } from '../types';

const releaseDateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' });

/** Año de estreno de un título. */
export function releaseYear(title: Pick<Title, 'releaseDate'>): number {
  return Number(title.releaseDate.slice(0, 4));
}

/** «2008-05-02» → «2 de mayo de 2008». */
export function formatReleaseDate(isoDate: string): string {
  return releaseDateFormat.format(new Date(`${isoDate}T00:00:00Z`));
}

/** 126 → «2 h 6 min»; 44 → «44 min». */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${String(rest)} min`;
  return rest === 0 ? `${String(hours)} h` : `${String(hours)} h ${String(rest)} min`;
}

/**
 * Duración legible de un título. En las series antepone el número de episodios
 * y marca la duración total como aproximada.
 */
export function formatRuntime(
  title: Pick<Title, 'type' | 'runtimeMinutes' | 'episodes'>,
): string | null {
  const duration = title.runtimeMinutes === null ? null : formatMinutes(title.runtimeMinutes);
  if (title.type !== 'series' || title.episodes === null) return duration;
  const episodes = `${String(title.episodes)} episodios`;
  return duration === null ? episodes : `${episodes} · aprox. ${duration}`;
}

const TYPE_LABELS: Record<TitleType, string> = {
  movie: 'Película',
  series: 'Serie',
  special: 'Especial',
};

/** Etiqueta en español del tipo de título. */
export function formatTitleType(type: TitleType): string {
  return TYPE_LABELS[type];
}

/** Año interno del universo: -1260 → «1260 a. C.». */
export function formatUniverseYear(year: number): string {
  return year < 0 ? `${String(-year)} a. C.` : String(year);
}

/** Fecha interna de un hecho, indicando si es aproximada o ajena a la línea temporal. */
export function formatEventDate(event: Pick<TimelineEvent, 'universeYear' | 'precision'>): string {
  if (event.universeYear === null || event.precision === 'outside-time') return 'Fuera del tiempo';
  const year = formatUniverseYear(event.universeYear);
  return event.precision === 'approximate' ? `Hacia ${year}` : year;
}
