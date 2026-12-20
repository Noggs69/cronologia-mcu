/**
 * Fiabilidad de la fecha interna de un hecho.
 * - `exact`: el año está fijado por la propia ficción.
 * - `approximate`: hay margen de duda o la ubicación es provisional.
 * - `outside-time`: ocurre en otro universo o fuera de la línea temporal.
 */
export type TimelinePrecision = 'exact' | 'approximate' | 'outside-time';

/**
 * Hecho situado en la línea temporal interna del universo,
 * independiente de la fecha de estreno del título que lo cuenta.
 */
export interface TimelineEvent {
  id: string;
  /** `Title.id` del título donde ocurre. */
  titleId: string;
  label: string;
  description: string;
  /** Año dentro de la ficción (negativo = antes de Cristo); `null` si está fuera del tiempo. */
  universeYear: number | null;
  precision: TimelinePrecision;
  /** Marca el hecho que sitúa al título en la cronología. Hay exactamente uno por título. */
  isPrimary: boolean;
  /** Posición global en la línea interna (1 = lo más antiguo). */
  order: number;
}
