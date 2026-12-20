import type { ConnectionType } from '../../types';

/**
 * Color de cada tipo de conexión. Se usa tanto en el grafo (aristas y flechas SVG,
 * que necesitan un valor literal) como en las etiquetas de las listas.
 */
export const CONNECTION_COLORS: Record<ConnectionType, string> = {
  'post-credits': '#ffab4d',
  'direct-consequence': '#ff6b6b',
  setup: '#6fb0ff',
  'returning-character': '#86dc6c',
};
