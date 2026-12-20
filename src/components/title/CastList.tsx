import { useState } from 'react';
import type { CastEntry } from '../../logic/titleDetail';
import { Skeleton } from '../ui/Skeleton';
import styles from './CastList.module.css';

export interface CastListProps {
  cast: readonly CastEntry[];
  /** Fotos de TMDB indexadas por el nombre del intérprete. */
  photos?: Readonly<Record<string, string>>;
  /** Muestra el hueco de la foto mientras se resuelven las imágenes. */
  loading?: boolean;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Reparto principal: foto, intérprete y personaje al que da vida. */
export function CastList({ cast, photos = {}, loading = false }: CastListProps) {
  return (
    <ul className={styles.list}>
      {cast.map(({ actor, character }) => (
        <li key={`${actor}-${character?.id ?? 'x'}`} className={styles.item}>
          <CastPhoto actor={actor} photoUrl={photos[actor] ?? null} loading={loading} />
          <span className={styles.text}>
            <span className={styles.actor}>{actor}</span>
            {character ? (
              <span className={styles.character}>
                <span className="visually-hidden">como </span>
                {character.name}
                {character.alias !== null ? (
                  <span className={styles.alias}> · {character.alias}</span>
                ) : null}
              </span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

function CastPhoto({
  actor,
  photoUrl,
  loading,
}: {
  actor: string;
  photoUrl: string | null;
  loading: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (loading) {
    return <Skeleton width="3.25rem" height="3.25rem" radius="50%" />;
  }

  if (photoUrl === null || failed) {
    return (
      <span className={styles.fallback} aria-hidden="true">
        {initials(actor)}
      </span>
    );
  }

  return (
    <img
      className={styles.photo}
      src={photoUrl}
      alt={`Foto de ${actor}`}
      width={185}
      height={278}
      loading="lazy"
      decoding="async"
      onError={() => {
        setFailed(true);
      }}
    />
  );
}
