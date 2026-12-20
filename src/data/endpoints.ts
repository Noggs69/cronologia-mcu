/** Rutas de las que el cliente obtiene el dataset y las imágenes. */
export interface DataEndpoints {
  dataset: string;
  media: string;
}

/** API de Fastify: desarrollo, Docker y cualquier alojamiento con un proceso Node. */
export const API_ENDPOINTS: DataEndpoints = {
  dataset: '/api/dataset',
  media: '/api/media',
};

/**
 * Archivos JSON generados al compilar con `npm run build:static`, para alojamientos
 * estáticos como Cloudflare Pages, donde no hay servidor que responda a `/api`.
 */
export const STATIC_ENDPOINTS: DataEndpoints = {
  dataset: '/data/dataset.json',
  media: '/data/media.json',
};
