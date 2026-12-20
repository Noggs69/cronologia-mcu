import styles from './Skeleton.module.css';

export interface SkeletonProps {
  /** Ancho CSS; por defecto ocupa todo el contenedor. */
  width?: string;
  /** Alto CSS. */
  height?: string;
  /** Proporción CSS (por ejemplo `2 / 3`), alternativa a `height`. */
  aspectRatio?: string;
  /** Radio del borde. */
  radius?: string;
  className?: string;
}

/**
 * Bloque de carga con brillo animado. Es decorativo: el contenedor debe anunciar
 * la carga con `role="status"` o `aria-busy`.
 */
export function Skeleton({ width, height, aspectRatio, radius, className }: SkeletonProps) {
  return (
    <span
      className={[styles.skeleton, className].filter(Boolean).join(' ')}
      style={{ width, height, aspectRatio, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}
