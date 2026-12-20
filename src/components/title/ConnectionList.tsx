import { Link } from 'react-router';
import { releaseYear } from '../../logic/format';
import type { LinkedConnection } from '../../logic/titleDetail';
import { ConnectionBadge } from '../ui/ConnectionBadge';
import { Icon } from '../ui/Icon';
import { SpoilerGuard } from '../ui/SpoilerGuard';
import styles from './ConnectionList.module.css';

export interface ConnectionListProps {
  /** Conexiones que se listan, cada una con el título del otro extremo. */
  items: readonly LinkedConnection[];
  /** `incoming`: el otro título va antes; `outgoing`: va después. */
  direction: 'incoming' | 'outgoing';
  /** Decide si la explicación de una conexión debe ocultarse por spoilers. */
  isHidden: (item: LinkedConnection) => boolean;
}

/** Lista de conexiones de un título con otros, con enlace a cada ficha y su explicación. */
export function ConnectionList({ items, direction, isHidden }: ConnectionListProps) {
  return (
    <ul className={styles.list}>
      {items.map((item) => {
        const { connection, other } = item;
        return (
          <li key={connection.id} className={styles.item}>
            <div className={styles.head}>
              <Link to={`/titulo/${other.id}`} className={styles.link}>
                <Icon name={direction === 'incoming' ? 'arrowLeft' : 'arrowRight'} size={16} />
                <span>
                  {other.title} <span className={styles.year}>({releaseYear(other)})</span>
                </span>
              </Link>
              <ConnectionBadge type={connection.type} />
            </div>
            <SpoilerGuard
              compact
              hidden={isHidden(item)}
              subject={`la conexión con ${other.title}`}
            >
              <p className={styles.explanation}>{connection.explanation}</p>
            </SpoilerGuard>
          </li>
        );
      })}
    </ul>
  );
}
