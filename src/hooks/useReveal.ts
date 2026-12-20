import { type MotionProps, useReducedMotion } from 'motion/react';

export interface RevealOptions {
  /** Desplazamiento inicial en píxeles desde el que entra el elemento. */
  x?: number;
  y?: number;
  /** Retraso en segundos, para escalonar elementos vecinos. */
  delay?: number;
  /** Margen del área de detección, con sintaxis de `rootMargin`. */
  margin?: string;
}

type RevealProps = Pick<MotionProps, 'initial' | 'whileInView' | 'viewport' | 'transition'>;

const NO_ANIMATION: RevealProps = {};

/**
 * Propiedades de Motion para que un elemento aparezca al entrar en pantalla.
 * Si el sistema pide reducir el movimiento no devuelve ninguna: el elemento se
 * pinta directamente en su posición final, sin desplazamiento ni fundido.
 */
export function useReveal({
  x = 0,
  y = 0,
  delay = 0,
  margin = '0px 0px -8% 0px',
}: RevealOptions): RevealProps {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return NO_ANIMATION;
  return {
    initial: { opacity: 0, x, y },
    whileInView: { opacity: 1, x: 0, y: 0 },
    viewport: { once: true, margin },
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1], delay },
  };
}
