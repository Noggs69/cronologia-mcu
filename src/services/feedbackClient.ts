import { FEEDBACK_ENDPOINT } from '../config/feedback';
import {
  buildFeedbackPayload,
  isFeedbackEndpointReady,
  type FeedbackDraft,
} from '../logic/feedback';

/** Fallo al enviar un comentario, con un mensaje apto para mostrar. */
export class FeedbackError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FeedbackError';
  }
}

const NOT_CONFIGURED =
  'El formulario todavía no está conectado, así que el comentario no se ha enviado.';
const NETWORK = 'No se ha podido enviar el comentario. Revisa tu conexión e inténtalo de nuevo.';
const REJECTED = 'No se ha podido enviar el comentario. Inténtalo de nuevo en un momento.';

/**
 * Envía el comentario con `fetch` en JSON, en el formato que acepta Formspree.
 * No guarda nada en el navegador: si la petición falla, lanza `FeedbackError`.
 * @throws {FeedbackError} si falta el endpoint, no hay red o el servicio responde con error.
 */
export async function sendFeedback(
  draft: FeedbackDraft,
  endpoint: string = FEEDBACK_ENDPOINT,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  if (!isFeedbackEndpointReady(endpoint)) {
    throw new FeedbackError(NOT_CONFIGURED);
  }

  let response: Response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(buildFeedbackPayload(draft)),
    });
  } catch {
    throw new FeedbackError(NETWORK);
  }

  if (!response.ok) {
    throw new FeedbackError(REJECTED);
  }
}
