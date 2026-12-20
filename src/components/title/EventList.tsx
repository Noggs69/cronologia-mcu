import { formatEventDate } from '../../logic/format';
import type { TimelineEvent } from '../../types';
import styles from './EventList.module.css';

export interface EventListProps {
  /** Hechos ordenados del más antiguo al más reciente. */
  events: readonly TimelineEvent[];
}

/** Hechos de un título situados en la línea temporal interna del universo. */
export function EventList({ events }: EventListProps) {
  return (
    <ol className={styles.list}>
      {events.map((event) => (
        <li key={event.id} className={styles.item}>
          <p className={styles.date}>{formatEventDate(event)}</p>
          <p className={styles.label}>{event.label}</p>
          <p className={styles.description}>{event.description}</p>
        </li>
      ))}
    </ol>
  );
}
