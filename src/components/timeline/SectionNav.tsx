import { useEffect, useRef } from 'react';
import styles from './SectionNav.module.css';

export interface SectionNavItem {
  /** Atributo `id` de la sección a la que salta. */
  id: string;
  label: string;
  /** Índice de color, de 1 a 7. */
  accent: number;
}

export interface SectionNavProps {
  /** Nombre accesible de la navegación. */
  label: string;
  items: readonly SectionNavItem[];
  /** Sección que ocupa ahora la pantalla. */
  activeId: string | null;
}

/**
 * Raíl horizontal con un punto por fase o etapa. Salta a cada sección y resalta
 * la que se está leyendo; en pantallas estrechas se desplaza en horizontal.
 */
export function SectionNav({ label, items, activeId }: SectionNavProps) {
  const listRef = useRef<HTMLOListElement>(null);

  // Mantiene a la vista el punto activo cuando el raíl no cabe entero.
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !active) return;
    const target = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
    list.scrollTo({ left: target, behavior: 'auto' });
  }, [activeId]);

  return (
    <nav className={styles.nav} aria-label={label}>
      <ol ref={listRef} className={styles.list}>
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <li key={item.id} className={styles.item} data-accent={item.accent}>
              <a
                href={`#${item.id}`}
                className={styles.link}
                aria-current={active ? 'true' : undefined}
              >
                <span className={styles.dot} aria-hidden="true" />
                {item.label}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
