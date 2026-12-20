import { useEffect, useState } from 'react';

/**
 * Indica qué sección de la página ocupa la franja central de la pantalla.
 * @param sectionIds Atributos `id` de las secciones, en orden de aparición.
 * @returns El id de la sección activa, o `null` si ninguna está en la franja.
 */
export function useActiveSection(sectionIds: readonly string[]): string | null {
  const [activeId, setActiveId] = useState<string | null>(null);
  const key = sectionIds.join('|');

  useEffect(() => {
    const ids = key === '' ? [] : key.split('|');
    const elements = ids.flatMap((id) => {
      const element = document.getElementById(id);
      return element ? [element] : [];
    });
    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        setActiveId(ids.find((id) => visible.has(id)) ?? null);
      },
      // Solo cuenta la franja que va del 30 % al 45 % de la altura de la ventana.
      { rootMargin: '-30% 0px -55% 0px' },
    );
    for (const element of elements) observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [key]);

  return activeId;
}
