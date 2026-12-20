import { Link } from 'react-router';
import type { ResolvedConnection } from '../../logic/graphSelection';
import { ConnectionBadge } from '../ui/ConnectionBadge';
import { SpoilerGuard } from '../ui/SpoilerGuard';
import styles from './ConnectionTextList.module.css';

export interface ConnectionTextListProps {
  /** Conexiones visibles en el mapa, en el orden del dataset. */
  connections: readonly ResolvedConnection[];
  /** Indica si la explicación entre dos títulos debe ocultarse por spoilers. */
  isHidden: (titleIds: readonly string[]) => boolean;
}

/**
 * Alternativa en texto al mapa: las mismas conexiones como lista desplegable,
 * pensada para lectores de pantalla y para quien prefiera leer en lugar de explorar el grafo.
 */
export function ConnectionTextList({ connections, isHidden }: ConnectionTextListProps) {
  return (
    <details className={styles.details}>
      <summary className={styles.summary}>
        Ver las {connections.length} conexiones como lista
      </summary>
      <ul className={styles.list}>
        {connections.map(({ connection, source, target }) => (
          <li key={connection.id} className={styles.item}>
            <p className={styles.pair}>
              <Link to={`/titulo/${source.id}`}>{source.title}</Link>
              <span aria-hidden="true"> → </span>
              <span className="visually-hidden"> conecta con </span>
              <Link to={`/titulo/${target.id}`}>{target.title}</Link>
            </p>
            <ConnectionBadge type={connection.type} />
            <div className={styles.text}>
              <SpoilerGuard
                compact
                hidden={isHidden([source.id, target.id])}
                subject={`la conexión entre ${source.title} y ${target.title}`}
              >
                <p>{connection.explanation}</p>
              </SpoilerGuard>
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}
