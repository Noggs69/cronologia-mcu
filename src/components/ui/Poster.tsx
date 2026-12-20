import { useState } from 'react';
import type { Title } from '../../types';
import { Skeleton } from './Skeleton';
import styles from './Poster.module.css';

export interface PosterProps {
  title: Pick<Title, 'title' | 'posterUrl' | 'phase'>;
  /** Muestra un esqueleto mientras el servidor resuelve las imágenes. */
  loading?: boolean;
  /** Texto alternativo. Vacío si el título ya aparece escrito al lado. */
  alt?: string;
  /** Carga inmediata en lugar de diferida; solo para la imagen principal de la página. */
  eager?: boolean;
}

/**
 * Póster de un título, cargado desde el CDN de imágenes de TMDB.
 * Si no hay imagen (sin clave de TMDB, sin resultado o fallo de red) dibuja
 * una carátula generada con CSS, de modo que la interfaz nunca queda rota.
 */
export function Poster({ title, loading = false, alt = '', eager = false }: PosterProps) {
  return (
    <div className={styles.frame} data-accent={title.phase}>
      {loading ? (
        <Skeleton height="100%" radius="0" />
      ) : (
        <PosterImage key={title.posterUrl ?? 'none'} title={title} alt={alt} eager={eager} />
      )}
    </div>
  );
}

function PosterImage({
  title,
  alt,
  eager,
}: Required<Pick<PosterProps, 'title' | 'alt' | 'eager'>>) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (title.posterUrl === null || failed) {
    return (
      <div
        className={styles.placeholder}
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
      >
        <span className={styles.placeholderTitle}>{title.title}</span>
      </div>
    );
  }

  return (
    <img
      className={styles.image}
      data-loaded={loaded}
      src={title.posterUrl}
      alt={alt}
      width={500}
      height={750}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={() => {
        setLoaded(true);
      }}
      onError={() => {
        setFailed(true);
      }}
    />
  );
}
