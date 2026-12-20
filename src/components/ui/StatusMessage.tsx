import type { ReactNode } from 'react';
import styles from './StatusMessage.module.css';

export interface StatusMessageProps {
  /** `error` se anuncia de inmediato; `info` y `empty`, sin interrumpir. */
  tone: 'error' | 'empty' | 'info';
  title: string;
  children?: ReactNode;
  /** Acción opcional, normalmente «Reintentar» o «Quitar filtros». */
  action?: { label: string; onClick: () => void };
  /** Versión reducida, para avisos dentro de otra sección. */
  compact?: boolean;
}

/** Mensaje de error, de lista vacía o informativo, con una acción opcional. */
export function StatusMessage({ tone, title, children, action, compact }: StatusMessageProps) {
  return (
    <div
      className={[styles.box, styles[tone], compact ? styles.compact : ''].join(' ')}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <p className={styles.title}>{title}</p>
      {children ? <div className={styles.body}>{children}</div> : null}
      {action ? (
        <button type="button" className={styles.action} onClick={action.onClick}>
          {action.label}
        </button>
      ) : null}
    </div>
  );
}
