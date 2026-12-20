import { useEffect } from 'react';

const SITE_NAME = 'Cronología MCU';

/** Actualiza el título de la pestaña; ayuda a orientarse a quien usa lector de pantalla. */
export function useDocumentTitle(title: string | null): void {
  useEffect(() => {
    document.title = title === null ? SITE_NAME : `${title} · ${SITE_NAME}`;
  }, [title]);
}
