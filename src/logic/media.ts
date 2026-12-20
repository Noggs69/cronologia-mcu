import type { Title, TitleMedia } from '../types';

/**
 * Combina un título del dataset con las imágenes resueltas por el servidor.
 * El tráiler no se toca: solo se usan los ids de canal oficial guardados en el dataset.
 */
export function withMedia(title: Title, media: TitleMedia | undefined): Title {
  if (!media) return title;
  return {
    ...title,
    posterUrl: media.posterUrl,
    backdropUrl: media.backdropUrl,
  };
}

/** URL de inserción del tráiler en el dominio sin cookies de YouTube. */
export function youtubeEmbedUrl(youtubeId: string): string {
  const params = new URLSearchParams({ autoplay: '1', rel: '0', modestbranding: '1' });
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?${params.toString()}`;
}
