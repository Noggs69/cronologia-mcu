import styles from './ToggleChip.module.css';

export interface ToggleChipProps {
  label: string;
  /** Si el filtro que representa está activo. */
  pressed: boolean;
  onToggle: () => void;
  /** Índice de color (1–7) del punto que acompaña a la etiqueta. */
  accent?: number;
  /** Color CSS del punto; tiene prioridad sobre `accent`. */
  color?: string;
}

/** Botón conmutable para filtros de selección múltiple. Expone su estado con `aria-pressed`. */
export function ToggleChip({ label, pressed, onToggle, accent, color }: ToggleChipProps) {
  const hasDot = accent !== undefined || color !== undefined;
  return (
    <button
      type="button"
      className={styles.chip}
      aria-pressed={pressed}
      data-accent={accent}
      onClick={onToggle}
    >
      {hasDot ? (
        <span className={styles.dot} style={color ? { background: color } : undefined} />
      ) : null}
      {label}
    </button>
  );
}
