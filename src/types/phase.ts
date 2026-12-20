/** Identificador numérico de una fase del MCU. */
export type PhaseId = 1 | 2 | 3 | 4 | 5 | 6;

/** Gran arco narrativo al que pertenece una fase. */
export type Saga = 'infinity' | 'multiverse';

/** Una fase del MCU: un bloque de estrenos con un arco propio. */
export interface Phase {
  id: PhaseId;
  /** Nombre visible, por ejemplo «Fase 3». */
  name: string;
  saga: Saga;
  /** Año del primer estreno de la fase. */
  startYear: number;
  /** Año del último estreno, o `null` si la fase sigue en curso. */
  endYear: number | null;
  /** Texto editorial propio que resume el sentido de la fase. */
  description: string;
}
