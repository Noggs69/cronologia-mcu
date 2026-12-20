/** Política de contenido: solo se permiten imágenes de TMDB y marcos de YouTube sin cookies. */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  // Pósters y fondos (CDN de imágenes) y logotipo de atribución (web de TMDB).
  "img-src 'self' data: https://image.tmdb.org https://www.themoviedb.org",
  'frame-src https://www.youtube-nocookie.com',
  // El formulario de opinión envía el comentario a Formspree.
  "connect-src 'self' https://formspree.io",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join('; ');

/**
 * Cabeceras de seguridad de todas las respuestas. Las comparten el servidor Fastify
 * y la versión estática (archivo `_headers` de Cloudflare Pages).
 */
export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'content-security-policy': CONTENT_SECURITY_POLICY,
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
};
