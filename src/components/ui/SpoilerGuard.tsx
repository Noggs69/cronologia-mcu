import { type ReactNode, useState } from 'react';
import { Icon } from './Icon';
import styles from './SpoilerGuard.module.css';

export interface SpoilerGuardProps {
  /** Si el contenido debe ocultarse (modo sin spoilers y título sin ver). */
  hidden: boolean;
  /** Qué se está ocultando, por ejemplo «la explicación de la trama». */
  subject: string;
  children: ReactNode;
  /** Versión en una línea, para listas. */
  compact?: boolean;
}

/**
 * Oculta contenido con destripes hasta que el usuario decide verlo.
 * El contenido oculto no se renderiza, así que tampoco lo leen los lectores de pantalla.
 */
export function SpoilerGuard({ hidden, subject, children, compact = false }: SpoilerGuardProps) {
  const [revealed, setRevealed] = useState(false);
  if (!hidden || revealed) return <>{children}</>;

  return (
    <div className={[styles.guard, compact ? styles.compact : ''].join(' ')}>
      <Icon name="eyeOff" size={compact ? 16 : 22} className={styles.icon} />
      <p className={styles.text}>
        {compact ? 'Oculto: aún no lo has visto.' : `Modo sin spoilers: hemos ocultado ${subject}.`}
      </p>
      <button
        type="button"
        className={styles.reveal}
        onClick={() => {
          setRevealed(true);
        }}
      >
        Mostrar<span className="visually-hidden"> {subject}</span>
      </button>
    </div>
  );
}
