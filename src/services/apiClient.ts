import { API_ENDPOINTS, STATIC_ENDPOINTS } from '../data/endpoints';
import { parseDataset, parseMediaResponse } from '../data/parseDataset';
import type { Dataset, MediaResponse } from '../types';

/** Con `vite build --mode static` los datos se leen de archivos generados al compilar. */
const ENDPOINTS = import.meta.env.MODE === 'static' ? STATIC_ENDPOINTS : API_ENDPOINTS;

/** Error de una llamada a la API propia, con un mensaje apto para mostrar al usuario. */
export class ApiError extends Error {
  constructor(
    /** Código HTTP, o 0 si no hubo respuesta. */
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function hasMessage(value: unknown): value is { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

/**
 * Pide JSON a la API y lo devuelve sin tipar, para validarlo después con Zod.
 * @throws {ApiError} si la red falla o el servidor responde con error.
 */
async function getJson(path: string, signal?: AbortSignal, cache?: RequestCache): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, { headers: { accept: 'application/json' }, signal, cache });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(
      0,
      'No se ha podido conectar con el servidor. Comprueba que está en marcha.',
    );
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // Un cuerpo vacío o no JSON se trata más abajo según el código de estado.
  }

  if (!response.ok) {
    const message = hasMessage(body)
      ? body.message
      : `El servidor ha respondido con un error (${String(response.status)}).`;
    throw new ApiError(response.status, message);
  }
  return body;
}

/** Descarga el dataset y lo valida en tiempo de ejecución. */
export async function fetchDataset(signal?: AbortSignal): Promise<Dataset> {
  return parseDataset(await getJson(ENDPOINTS.dataset, signal));
}

/** Descarga las imágenes de todos los títulos, resueltas en el servidor a partir de TMDB. */
export async function fetchMedia(signal?: AbortSignal): Promise<MediaResponse> {
  // Revalida siempre: una respuesta antigua en caché no trae las fotos del reparto.
  return parseMediaResponse(await getJson(ENDPOINTS.media, signal, 'no-cache'));
}
