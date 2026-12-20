import { Icon } from './Icon';
import styles from './WatchedToggle.module.css';

export interface WatchedToggleProps {
  /** Nombre del título, para el texto accesible. */
  titleName: string;
  watched: boolean;
  onToggle: () => void;
  /** `icon` es un botón redondo para tarjetas; `full` incluye texto visible. */
  variant?: 'icon' | 'full';
}

/** Botón para marcar o desmarcar un título como visto. */
export function WatchedToggle({
  titleName,
  watched,
  onToggle,
  variant = 'icon',
}: WatchedToggleProps) {
  // El nombre accesible empieza siempre por el texto visible, como pide WCAG 2.5.3.
  const action = watched ? 'Visto' : 'Marcar como visto';
  return (
    <button
      type="button"
      className={[styles.toggle, styles[variant]].join(' ')}
      aria-pressed={watched}
      aria-label={`${action}: ${titleName}`}
      title={variant === 'icon' ? (watched ? 'Quitar de vistos' : action) : undefined}
      onClick={onToggle}
    >
      <Icon name={watched ? 'check' : 'plus'} size={variant === 'icon' ? 18 : 20} />
      {variant === 'full' ? action : null}
    </button>
  );
}
