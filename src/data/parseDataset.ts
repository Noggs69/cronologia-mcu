import { z } from 'zod';
import type { Dataset, MediaResponse } from '../types';
import { datasetSchema, mediaResponseSchema } from './schema';

/** Error lanzado cuando unos datos no superan la validación en tiempo de ejecución. */
export class DataValidationError extends Error {
  /** Lista legible de problemas, uno por línea. */
  readonly details: string;

  constructor(subject: string, details: string) {
    super(`${subject} no es válido:\n${details}`);
    this.name = 'DataValidationError';
    this.details = details;
  }
}

function parseWith<T>(schema: z.ZodType<T>, raw: unknown, subject: string): T {
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new DataValidationError(subject, z.prettifyError(result.error));
  }
  return result.data;
}

/**
 * Valida el contenido de `data/mcu.json` (estructura e integridad referencial).
 * @throws {DataValidationError} si algún campo o referencia es incorrecto.
 */
export function parseDataset(raw: unknown): Dataset {
  return parseWith(datasetSchema, raw, 'El dataset');
}

/**
 * Valida la respuesta de `GET /api/media`.
 * @throws {DataValidationError} si la respuesta no tiene la forma esperada.
 */
export function parseMediaResponse(raw: unknown): MediaResponse {
  return parseWith(mediaResponseSchema, raw, 'La respuesta de medios');
}
