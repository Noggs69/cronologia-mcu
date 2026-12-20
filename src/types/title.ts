import type { PhaseId } from './phase';

/** Formato de un título del MCU. */
export type TitleType = 'movie' | 'series' | 'special';

/**
 * Estado editorial de la ficha.
 * - `complete`: todos los textos están escritos.
 * - `pending`: solo hay datos básicos; falta la explicación de la trama.
 */
export type TitleStatus = 'complete' | 'pending';

/** Intérprete y personaje que encarna en un título concreto. */
export interface CastMember {
  actor: string;
  /** Referencia a `Character.id`. */
  characterId: string;
}

/** Enlace a una ficha oficial del título. */
export interface OfficialLink {
  kind: 'marvel' | 'disneyplus';
  url: string;
}

/** Referencia al título en The Movie Database, usada para cargar imágenes. */
export interface TmdbRef {
  /** Id en TMDB. Si es `null`, el servidor lo busca por título original y año. */
  id: number | null;
  mediaType: 'movie' | 'tv';
}

/**
 * Explicación original de la trama, dividida en tres partes.
 * En las películas la suma de las tres debe tener entre 150 y 250 palabras.
 */
export interface PlotExplanation {
  /** Qué ocurre en la historia. */
  whatHappens: string;
  /** Qué papel juega dentro de la saga. */
  roleInSaga: string;
  /** Qué deja preparado para lo siguiente. */
  setsUp: string;
}

/** Película, serie (una entrada por temporada) o especial del MCU. */
export interface Title {
  /** Slug estable, usado en URL y referencias. */
  id: string;
  /** Título en español. */
  title: string;
  originalTitle: string;
  type: TitleType;
  phase: PhaseId;
  status: TitleStatus;
  /** Fecha de estreno en Estados Unidos, formato `AAAA-MM-DD`. */
  releaseDate: string;
  /** Duración en minutos. En las series es la suma aproximada de la temporada. */
  runtimeMinutes: number | null;
  /** Número de episodios; `null` en películas y especiales. */
  episodes: number | null;
  /** Número de temporada cuando una serie tiene varias entradas. */
  season: number | null;
  /** Posición en la línea temporal interna del universo (1 = lo más antiguo). */
  chronologicalOrder: number;
  cast: CastMember[];
  tmdb: TmdbRef;
  /** Siempre `null` en el dataset: se rellena en ejecución con datos de TMDB. */
  posterUrl: string | null;
  /** Siempre `null` en el dataset: se rellena en ejecución con datos de TMDB. */
  backdropUrl: string | null;
  /** Id del tráiler en un canal oficial de YouTube, o `null` si no hay uno verificado. */
  trailerYoutubeId: string | null;
  officialLinks: OfficialLink[];
  /** Presentación breve y sin destripes. */
  synopsis: string;
  /** `null` mientras la ficha esté en estado `pending`. */
  plotExplanation: PlotExplanation | null;
}
