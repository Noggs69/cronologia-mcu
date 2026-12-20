import styles from './ProgressBar.module.css';

export interface ProgressBarProps {
  /** Nombre accesible, por ejemplo «Progreso de la Fase 2». */
  label: string;
  /** Porcentaje de 0 a 100. */
  percent: number;
  /** Texto que leen los lectores de pantalla en lugar del porcentaje. */
  valueText?: string;
  /** Barra más fina, para cabeceras de sección. */
  thin?: boolean;
}

/** Barra de progreso accesible. El color sale de la variable CSS `--accent`. */
export function ProgressBar({ label, percent, valueText, thin = false }: ProgressBarProps) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      className={[styles.track, thin ? styles.thin : ''].join(' ')}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={valueText}
    >
      <div className={styles.fill} style={{ width: `${String(value)}%` }} />
    </div>
  );
}
