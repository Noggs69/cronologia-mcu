/** Datos del formulario de opinión, ya recortados. */
export interface FeedbackDraft {
  /** Estrellas de 1 a 5, o `null` si todavía no se ha elegido. */
  rating: number | null;
  comment: string;
  /** Nombre o usuario de Instagram. Puede quedar vacío. */
  contact: string;
}

/** Errores de validación, uno por campo. */
export interface FeedbackErrors {
  rating?: string;
  comment?: string;
}

/** Cuerpo JSON que se envía al endpoint, con los nombres que espera Formspree. */
export interface FeedbackPayload {
  rating: number;
  comment: string;
  name: string;
  _subject: string;
}

export const FEEDBACK_SUBJECT = 'Comentario de Cronología MCU';

const PLACEHOLDER = 'PEGA_AQUI_TU_ENDPOINT';

/**
 * `true` si el endpoint ya se ha configurado con una URL https.
 * El texto de ejemplo y cualquier valor que no sea una URL se rechazan.
 */
export function isFeedbackEndpointReady(endpoint: string): boolean {
  const value = endpoint.trim();
  if (value === '' || value === PLACEHOLDER) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Comprueba la valoración y el comentario obligatorio. El contacto es opcional. */
export function validateFeedback(draft: FeedbackDraft): FeedbackErrors {
  const errors: FeedbackErrors = {};
  if (
    draft.rating === null ||
    !Number.isInteger(draft.rating) ||
    draft.rating < 1 ||
    draft.rating > 5
  ) {
    errors.rating = 'Elige una valoración de 1 a 5 estrellas.';
  }
  if (draft.comment.trim() === '') {
    errors.comment = 'Escribe qué mejorarías o qué te ha gustado.';
  }
  return errors;
}

/** Prepara el JSON del envío. Solo debe llamarse con un borrador ya validado. */
export function buildFeedbackPayload(draft: FeedbackDraft): FeedbackPayload {
  if (draft.rating === null) {
    throw new Error('No se puede enviar un comentario sin valoración.');
  }
  return {
    rating: draft.rating,
    comment: draft.comment.trim(),
    name: draft.contact.trim(),
    _subject: FEEDBACK_SUBJECT,
  };
}
