import { Link } from 'react-router';
import type { Title } from '../../types';
import { Icon } from '../ui/Icon';
import styles from './TitlePager.module.css';

export interface TitlePagerProps {
  previous: Title | null;
  next: Title | null;
  /** Nombre del orden activo, por ejemplo «orden de estreno». */
  orderName: string;
}

/** Enlaces al título anterior y al siguiente según el orden activo. */
export function TitlePager({ previous, next, orderName }: TitlePagerProps) {
  return (
    <nav className={styles.pager} aria-label={`Anterior y siguiente en ${orderName}`}>
      {previous ? (
        <Link to={`/titulo/${previous.id}`} className={styles.link} rel="prev">
          <span className={styles.label}>
            <Icon name="arrowLeft" size={14} /> Anterior
          </span>
          <span className={styles.name}>{previous.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link to={`/titulo/${next.id}`} className={`${styles.link} ${styles.next}`} rel="next">
          <span className={styles.label}>
            Siguiente <Icon name="arrowRight" size={14} />
          </span>
          <span className={styles.name}>{next.title}</span>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
