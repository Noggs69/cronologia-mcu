import { Skeleton } from '../ui/Skeleton';
import styles from './TitleSkeleton.module.css';

/** Esqueleto de la ficha de un título mientras se descarga el dataset. */
export function TitleSkeleton() {
  return (
    <div className={`container ${styles.wrapper}`} role="status" aria-label="Cargando la ficha">
      <div className={styles.hero}>
        <Skeleton aspectRatio="2 / 3" radius="var(--radius-md)" className={styles.poster} />
        <div className={styles.lines}>
          <Skeleton width="10rem" height="1rem" />
          <Skeleton width="min(100%, 30rem)" height="3.6rem" />
          <Skeleton width="min(100%, 34rem)" height="4.5rem" />
          <Skeleton width="min(100%, 22rem)" height="2.9rem" radius="var(--radius-pill)" />
        </div>
      </div>
      <Skeleton width="min(100%, 44rem)" height="1.1rem" />
      <Skeleton width="min(100%, 40rem)" height="1.1rem" />
      <Skeleton width="min(100%, 42rem)" height="1.1rem" />
    </div>
  );
}
