import type { CastEntry } from '../../logic/titleDetail';
import styles from './CastList.module.css';

export interface CastListProps {
  cast: readonly CastEntry[];
}

/** Reparto principal: intérprete y personaje al que da vida. */
export function CastList({ cast }: CastListProps) {
  return (
    <ul className={styles.list}>
      {cast.map(({ actor, character }) => (
        <li key={`${actor}-${character?.id ?? 'x'}`} className={styles.item}>
          <span className={styles.actor}>{actor}</span>
          {character ? (
            <span className={styles.character}>
              <span className="visually-hidden">como </span>
              {character.name}
              {character.alias !== null ? (
                <span className={styles.alias}> · {character.alias}</span>
              ) : null}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
