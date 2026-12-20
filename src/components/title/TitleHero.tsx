import { useState } from 'react';
import {
  formatEventDate,
  formatReleaseDate,
  formatRuntime,
  formatTitleType,
} from '../../logic/format';
import type { Phase, TimelineEvent, Title } from '../../types';
import { Icon } from '../ui/Icon';
import { Poster } from '../ui/Poster';
import { WatchedToggle } from '../ui/WatchedToggle';
import { TrailerButton } from './TrailerButton';
import styles from './TitleHero.module.css';

const LINK_LABELS: Record<Title['officialLinks'][number]['kind'], string> = {
  marvel: 'Ficha oficial en Marvel.com',
  disneyplus: 'Ver en Disney+',
};

export interface TitleHeroProps {
  title: Title;
  phase: Phase | null;
  /** Hecho que sitúa al título en la línea temporal interna. */
  primaryEvent: TimelineEvent | null;
  /** Texto con la posición en el orden activo, por ejemplo «N.º 12 de 63 en orden de estreno». */
  positionLabel: string;
  watched: boolean;
  onToggleWatched: () => void;
  /** `true` mientras se resuelven las imágenes de TMDB. */
  mediaLoading: boolean;
  /** Ficha del título en TMDB, para atribuir las imágenes. */
  tmdbUrl: string | null;
}

/**
 * Cabecera de la ficha: imagen de fondo, póster, datos de estreno y duración,
 * y las acciones principales (marcar como visto, tráiler y enlace oficial).
 */
export function TitleHero({
  title,
  phase,
  primaryEvent,
  positionLabel,
  watched,
  onToggleWatched,
  mediaLoading,
  tmdbUrl,
}: TitleHeroProps) {
  const [backdropFailed, setBackdropFailed] = useState(false);
  const runtime = formatRuntime(title);
  const showBackdrop = title.backdropUrl !== null && !backdropFailed;

  return (
    <header className={styles.hero} data-accent={title.phase}>
      <div className={styles.backdrop} aria-hidden="true">
        {showBackdrop && title.backdropUrl ? (
          <img
            className={styles.backdropImage}
            src={title.backdropUrl}
            alt=""
            decoding="async"
            onError={() => {
              setBackdropFailed(true);
            }}
          />
        ) : null}
      </div>

      <div className={`container ${styles.inner}`}>
        <div className={styles.poster}>
          <Poster title={title} loading={mediaLoading} alt={`Póster de ${title.title}`} eager />
        </div>

        <div className={styles.info}>
          <p className={styles.kicker}>
            {formatTitleType(title.type)}
            {phase ? ` · ${phase.name}` : ''}
            {title.season !== null ? ` · Temporada ${String(title.season)}` : ''}
          </p>
          <h1 className={styles.title}>{title.title}</h1>
          {title.originalTitle !== title.title ? (
            <p className={styles.original}>
              Título original: <span lang="en">{title.originalTitle}</span>
            </p>
          ) : null}

          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt>Estreno</dt>
              <dd>{formatReleaseDate(title.releaseDate)}</dd>
            </div>
            <div className={styles.fact}>
              <dt>Duración</dt>
              <dd>{runtime ?? 'Por confirmar'}</dd>
            </div>
            {primaryEvent ? (
              <div className={styles.fact}>
                <dt>En la ficción</dt>
                <dd>{formatEventDate(primaryEvent)}</dd>
              </div>
            ) : null}
            <div className={styles.fact}>
              <dt>Posición</dt>
              <dd>{positionLabel}</dd>
            </div>
          </dl>

          <div className={styles.actions}>
            <WatchedToggle
              variant="full"
              titleName={title.title}
              watched={watched}
              onToggle={onToggleWatched}
            />
            {title.trailerYoutubeId !== null ? (
              <TrailerButton youtubeId={title.trailerYoutubeId} titleName={title.title} />
            ) : (
              <p className={styles.noTrailer}>Sin tráiler oficial enlazado</p>
            )}
            {title.officialLinks.map((link) => (
              <a
                key={link.url}
                className={styles.official}
                href={link.url}
                target="_blank"
                rel="noreferrer noopener"
              >
                {LINK_LABELS[link.kind]}
                <Icon name="external" size={16} />
                <span className="visually-hidden"> (se abre en una pestaña nueva)</span>
              </a>
            ))}
          </div>

          {tmdbUrl !== null ? (
            <p className={styles.credit}>
              Imágenes:{' '}
              <a href={tmdbUrl} target="_blank" rel="noreferrer noopener">
                TMDB
                <span className="visually-hidden"> (se abre en una pestaña nueva)</span>
              </a>
            </p>
          ) : null}
        </div>
      </div>
    </header>
  );
}
