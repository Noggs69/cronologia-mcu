const PATHS = {
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4',
  play: 'M8 5.5v13l11-6.5z',
  shuffle: 'M3 7h3l9 10h6M18 14l3 3-3 3M3 17h3l3-3.3M13 10.3L15 7h6M18 4l3 3-3 3',
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
  external: 'M14 5h5v5M19 5l-8 8M11 7H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-5',
  eyeOff:
    'M3 3l18 18M10.5 6.1A9.7 9.7 0 0 1 12 6c5 0 8.5 4 9.5 6a13 13 0 0 1-2.3 3.1M6.2 7.8A13 13 0 0 0 2.5 12c1 2 4.5 6 9.5 6a9.6 9.6 0 0 0 3.7-.7M9.9 9.9a3 3 0 0 0 4.2 4.2',
  clock: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM12 7v5l3 2',
  calendar:
    'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4',
  graph:
    'M6 8a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM18 8a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM12 20a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM8 6h8M7 7.7l4 8.5M17 7.7l-4 8.5',
  reset: 'M4 5v5h5M5 10a8 8 0 1 1-1 5',
} as const;

/** Nombres de los iconos disponibles. */
export type IconName = keyof typeof PATHS;

export interface IconProps {
  name: IconName;
  /** Lado del icono en píxeles. */
  size?: number;
  className?: string;
}

/**
 * Icono de trazo en SVG. Es decorativo: siempre va oculto a los lectores de pantalla,
 * así que el control que lo contiene debe tener texto o `aria-label`.
 */
export function Icon({ name, size = 18, className }: IconProps) {
  const filled = name === 'play';
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={filled ? 0 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
