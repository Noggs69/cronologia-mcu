import type { PlotExplanation } from '../types';

/**
 * Normaliza un texto para comparaciones: minúsculas, sin tildes ni signos.
 * «¿Qué pasaría si...?» → «que pasaria si».
 */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Cuenta las palabras de un texto separadas por espacios. */
export function countWords(value: string): number {
  const trimmed = value.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

/** Número total de palabras de una explicación de trama. */
export function explanationWordCount(explanation: PlotExplanation): number {
  return (
    countWords(explanation.whatHappens) +
    countWords(explanation.roleInSaga) +
    countWords(explanation.setsUp)
  );
}
