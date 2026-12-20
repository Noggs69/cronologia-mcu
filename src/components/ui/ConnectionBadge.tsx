import { CONNECTION_TYPE_LABELS } from '../../logic/graph';
import type { ConnectionType } from '../../types';
import { CONNECTION_COLORS } from './connectionStyle';
import styles from './ConnectionBadge.module.css';

export interface ConnectionBadgeProps {
  type: ConnectionType;
}

/** Etiqueta con el tipo de una conexión y su color distintivo. */
export function ConnectionBadge({ type }: ConnectionBadgeProps) {
  return (
    <span className={styles.badge}>
      <span className={styles.dot} style={{ background: CONNECTION_COLORS[type] }} />
      {CONNECTION_TYPE_LABELS[type]}
    </span>
  );
}
