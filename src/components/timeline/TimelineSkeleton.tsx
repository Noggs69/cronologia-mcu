import { Skeleton } from '../ui/Skeleton';
import styles from './TimelineSkeleton.module.css';

const CARDS = Array.from({ length: 12 }, (_, index) => index);

/** Esqueleto de la línea temporal mientras se descarga el dataset. */
export function TimelineSkeleton() {
  return (
    <div className={styles.wrapper} role="status" aria-label="Cargando la cronología">
      <Skeleton width="min(100%, 46rem)" height="9rem" radius="var(--radius-lg)" />
      <div className={styles.header}>
        <Skeleton width="5rem" height="4rem" />
        <Skeleton width="min(100%, 18rem)" height="2.4rem" />
        <Skeleton width="min(100%, 34rem)" height="1rem" />
      </div>
      <div className={styles.grid}>
        {CARDS.map((index) => (
          <div key={index} className={styles.card}>
            <Skeleton aspectRatio="2 / 3" radius="var(--radius-md)" />
            <Skeleton width="55%" height="0.8rem" />
            <Skeleton width="85%" height="1.1rem" />
          </div>
        ))}
      </div>
    </div>
  );
}
