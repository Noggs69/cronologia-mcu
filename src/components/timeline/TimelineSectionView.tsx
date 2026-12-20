import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { useReveal } from '../../hooks/useReveal';
import { formatEventDate } from '../../logic/format';
import type { ProgressSummary } from '../../logic/progress';
import type { EraEventsView, TimelineSection } from '../../logic/timeline';
import { ProgressBar } from '../ui/ProgressBar';
import styles from './TimelineSectionView.module.css';

export interface TimelineSectionViewProps {
  section: TimelineSection;
  /** Posición de la sección en la página (desde 1); se muestra como número grande. */
  position: number;
  /** Progreso del usuario dentro de la sección. */
  progress: ProgressSummary;
  /** Hechos internos de la etapa; `null` en las secciones por fase. */
  events: EraEventsView | null;
  /** Tarjetas de la sección, como elementos `<li>`. */
  children: ReactNode;
}

/**
 * Bloque de la línea temporal para una fase o una etapa: cabecera con su
 * descripción y progreso, rejilla de tarjetas y, en orden cronológico,
 * la lista desplegable de hechos clave.
 */
export function TimelineSectionView({
  section,
  position,
  progress,
  events,
  children,
}: TimelineSectionViewProps) {
  const headingId = `${section.id}-titulo`;
  const reveal = useReveal({ x: -32, margin: '0px 0px -15% 0px' });
  const filtered = section.titles.length !== section.totalTitles;

  return (
    <section
      id={section.id}
      className={styles.section}
      data-accent={section.accent}
      aria-labelledby={headingId}
    >
      <motion.header className={styles.header} {...reveal}>
        <span className={styles.number} aria-hidden="true">
          {String(position).padStart(2, '0')}
        </span>
        <div className={styles.heading}>
          <p className={styles.caption}>{section.caption}</p>
          <h2 id={headingId} className={styles.name}>
            {section.name}
          </h2>
          <p className={styles.description}>{section.description}</p>
        </div>
        <div className={styles.progress}>
          <p className={styles.progressText}>
            <strong>
              {progress.watched} de {progress.total}
            </strong>{' '}
            vistos
            {filtered ? (
              <span className={styles.filtered}>
                {' '}
                · mostrando {section.titles.length} de {section.totalTitles}
              </span>
            ) : null}
          </p>
          <ProgressBar
            thin
            label={`Progreso en ${section.name}`}
            percent={progress.percent}
            valueText={`${String(progress.watched)} de ${String(progress.total)} vistos`}
          />
        </div>
      </motion.header>

      <ul className={styles.grid}>{children}</ul>

      {events && events.visible.length + events.hiddenCount > 0 ? (
        <details className={styles.events}>
          <summary className={styles.eventsSummary}>
            Hechos clave de esta etapa
            <span className={styles.eventsCount}>{events.visible.length + events.hiddenCount}</span>
          </summary>
          <ol className={styles.eventList}>
            {events.visible.map(({ event, titleName }) => (
              <li key={event.id} className={styles.event}>
                <span className={styles.eventDate}>{formatEventDate(event)}</span>
                <div>
                  <p className={styles.eventLabel}>{event.label}</p>
                  <p className={styles.eventDescription}>{event.description}</p>
                  <p className={styles.eventSource}>{titleName}</p>
                </div>
              </li>
            ))}
          </ol>
          {events.hiddenCount > 0 ? (
            <p className={styles.eventsHidden}>
              {events.hiddenCount === 1
                ? 'Hay 1 hecho oculto de un título que aún no has visto.'
                : `Hay ${String(events.hiddenCount)} hechos ocultos de títulos que aún no has visto.`}
            </p>
          ) : null}
        </details>
      ) : null}
    </section>
  );
}
