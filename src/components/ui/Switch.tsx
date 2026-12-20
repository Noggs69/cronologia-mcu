import styles from './Switch.module.css';

export interface SwitchProps {
  label: string;
  /** Explicación breve bajo la etiqueta. */
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Interruptor de activado/desactivado con `role="switch"`. */
export function Switch({ label, description, checked, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={styles.switch}
      onClick={() => {
        onChange(!checked);
      }}
    >
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {description ? <span className={styles.description}>{description}</span> : null}
      </span>
    </button>
  );
}
