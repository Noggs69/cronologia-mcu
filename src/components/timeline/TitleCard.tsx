import { motion } from 'motion/react';
import { memo } from 'react';
import { Link } from 'react-router';
import { useReveal } from '../../hooks/useReveal';
import { formatRuntime, formatTitleType } from '../../logic/format';
import type { TitleDateLabel } from '../../logic/timeline';
import type { Title } from '../../types';
import { Poster } from '../ui/Poster';
import { WatchedToggle } from '../ui/WatchedToggle';
import styles from './TitleCard.module.css';

export interface TitleCardProps {
  title: Title;
  /** Fecha que se muestra: estreno o momento de la ficción, según el orden activo. */
  date: TitleDateLabel;
  watched: boolean;
  onToggleWatched: (titleId: string) => void;
  /** `true` mientras se resuelven las imágenes de TMDB. */
  mediaLoading: boolean;
  /** Posición dentro de la sección; escalona la animación de entrada. */
  index: number;
}

/**
 * Tarjeta de un título en la línea temporal. Toda la tarjeta enlaza a la ficha y
 * el botón de «visto» queda por encima como control independiente.
 */
export const TitleCard = memo(function TitleCard({
  title,
  date,
  watched,
  onToggleWatched,
  mediaLoading,
  index,
}: TitleCardProps) {
  const runtime = formatRuntime(title);
  const reveal = useReveal({ y: 28, delay: (index % 6) * 0.05 });
  return (
    <motion.li className={styles.item} {...reveal}>
      <article className={styles.card} data-watched={watched} data-accent={title.phase}>
        <div className={styles.posterWrap}>
          <Poster title={title} loading={mediaLoading} />
          <span className={styles.type}>{formatTitleType(title.type)}</span>
        </div>
        <div className={styles.body}>
          <p className={styles.date}>
            <span className="visually-hidden">{date.prefix}: </span>
            {date.label}
          </p>
          <h3 className={styles.title}>
            <Link to={`/titulo/${title.id}`} className={styles.link}>
              {title.title}
            </Link>
          </h3>
          <p className={styles.meta}>
            {title.status === 'pending'
              ? 'Ficha en preparación'
              : (runtime ?? 'Duración por confirmar')}
          </p>
        </div>
        <div className={styles.toggle}>
          <WatchedToggle
            titleName={title.title}
            watched={watched}
            onToggle={() => {
              onToggleWatched(title.id);
            }}
          />
        </div>
      </article>
    </motion.li>
  );
});
