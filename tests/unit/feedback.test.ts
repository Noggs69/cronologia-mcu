import { describe, expect, it } from 'vitest';
import {
  buildFeedbackPayload,
  isFeedbackEndpointReady,
  validateFeedback,
} from '../../src/logic/feedback';
import { FeedbackError, sendFeedback } from '../../src/services/feedbackClient';

const draft = {
  rating: 4,
  comment: '  Me ha gustado el orden cronológico.  ',
  contact: '  @nacho  ',
};

describe('validación del comentario', () => {
  it('exige valoración y comentario, y deja el contacto opcional', () => {
    expect(validateFeedback({ rating: null, comment: '   ', contact: '' })).toEqual({
      rating: 'Elige una valoración de 1 a 5 estrellas.',
      comment: 'Escribe qué mejorarías o qué te ha gustado.',
    });
    expect(validateFeedback({ rating: 5, comment: 'Genial', contact: '' })).toEqual({});
  });

  it('rechaza valoraciones fuera de 1 a 5', () => {
    expect(validateFeedback({ rating: 0, comment: 'Hola', contact: '' }).rating).toBeDefined();
    expect(validateFeedback({ rating: 6, comment: 'Hola', contact: '' }).rating).toBeDefined();
  });

  it('recorta el texto y usa los nombres de campo de Formspree', () => {
    expect(buildFeedbackPayload(draft)).toEqual({
      rating: 4,
      comment: 'Me ha gustado el orden cronológico.',
      name: '@nacho',
      _subject: 'Comentario de Cronología MCU',
    });
  });

  it('solo acepta un endpoint https ya configurado', () => {
    expect(isFeedbackEndpointReady('PEGA_AQUI_TU_ENDPOINT')).toBe(false);
    expect(isFeedbackEndpointReady('')).toBe(false);
    expect(isFeedbackEndpointReady('http://formspree.io/f/abc')).toBe(false);
    expect(isFeedbackEndpointReady('https://formspree.io/f/abc123')).toBe(true);
  });
});

describe('envío del comentario', () => {
  it('no llama a la red mientras el endpoint es el texto de ejemplo', async () => {
    let called = false;
    const fetchImpl: typeof fetch = () => {
      called = true;
      return Promise.resolve(new Response('{}', { status: 200 }));
    };
    await expect(sendFeedback(draft, 'PEGA_AQUI_TU_ENDPOINT', fetchImpl)).rejects.toBeInstanceOf(
      FeedbackError,
    );
    expect(called).toBe(false);
  });

  it('envía JSON con Accept application/json y no guarda nada', async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const fetchImpl: typeof fetch = (input, init) => {
      calls.push({ url: String(input), init });
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    };
    await sendFeedback(draft, 'https://formspree.io/f/abc123', fetchImpl);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe('https://formspree.io/f/abc123');
    expect(calls[0]?.init?.method).toBe('POST');
    const headers = new Headers(calls[0]?.init?.headers);
    expect(headers.get('Accept')).toBe('application/json');
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({
      rating: 4,
      comment: 'Me ha gustado el orden cronológico.',
      name: '@nacho',
      _subject: 'Comentario de Cronología MCU',
    });
  });

  it('avisa si el servicio responde con error', async () => {
    const fetchImpl: typeof fetch = () => Promise.resolve(new Response('no', { status: 422 }));
    await expect(sendFeedback(draft, 'https://formspree.io/f/abc123', fetchImpl)).rejects.toThrow(
      'No se ha podido enviar el comentario.',
    );
  });

  it('avisa si no hay red', async () => {
    const fetchImpl: typeof fetch = () => Promise.reject(new Error('offline'));
    await expect(sendFeedback(draft, 'https://formspree.io/f/abc123', fetchImpl)).rejects.toThrow(
      'Revisa tu conexión',
    );
  });
});
