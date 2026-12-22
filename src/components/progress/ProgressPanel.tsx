import { Link } from 'react-router';
import { formatMinutes } from '../../logic/format';
import type { ProgressSummary } from '../../logic/progress';
import type { Title } from '../../types';
import { Icon } from '../ui/Icon';
import { ProgressBar } from '../ui/ProgressBar';
import { Switch } from '../ui/Switch';
import styles from './ProgressPanel.module.css';

export interface ProgressPanelProps {
  /** Resumen global de lo visto. */
  summary: ProgressSummary;
  /** Siguiente título sin ver en el orden activo; `null` si no queda ninguno. */
  nextTitle: Title | null;
  /** Abre un título sin ver elegido al azar. */
  onSurprise: () => void;
  spoilerShield: boolean;
  onSpoilerShieldChange: (enabled: boolean) => void;
  /** Borra todo el progreso guardado. */
  onReset: () => void;
}

/**
 * Panel de progreso: cuánto se ha visto, qué toca después, el botón «Sorpréndeme»
 * y el interruptor del modo sin spoilers.
 */
export function ProgressPanel({
  summary,
  nextTitle,
  onSurprise,
  spoilerShield,
  onSpoilerShieldChange,
  onReset,
}: ProgressPanelProps) {
  const finished = summary.total > 0 && summary.watched === summary.total;

  return (
    <section className={styles.panel} aria-labelledby="progreso-titulo">
      <div className={styles.top}>
        <h2 id="progreso-titulo" className={styles.heading}>
          Tu progreso
        </h2>
        <p className={styles.percent} aria-hidden="true">
          {summary.percent}
          <span className={styles.percentSign}>%</span>
        </p>
      </div>

      <ProgressBar
        label="Progreso total"
        percent={summary.percent}
        valueText={`${String(summary.watched)} de ${String(summary.total)} títulos vistos`}
      />
      <p className={styles.figures}>
        <strong>{summary.watched}</strong> de {summary.total} títulos ·{' '}
        <strong>{formatMinutes(summary.minutesWatched)}</strong> de{' '}
        {formatMinutes(summary.minutesTotal)}
      </p>

      <div className={styles.actions}>
        {nextTitle ? (
          <Link to={`/titulo/${nextTitle.id}`} className={styles.next}>
            <span className={styles.nextLabel}>Siguiente por ver</span>
            <span className={styles.nextTitle}>
              {nextTitle.title}
              <Icon name="arrowRight" size={16} />
            </span>
          </Link>
        ) : (
          <p className={styles.done}>
            {finished ? 'Lo has visto todo. Enhorabuena.' : 'No hay títulos pendientes.'}
          </p>
        )}
        <button
          type="button"
          className={styles.surprise}
          onClick={onSurprise}
          disabled={nextTitle === null}
        >
          <Icon name="shuffle" />
          Sorpréndeme
        </button>
      </div>

      <div className={styles.bottom}>
        <Switch
          label="Modo sin spoilers"
          description="Oculta la trama, los hechos y las conexiones de lo que no has visto."
          checked={spoilerShield}
          onChange={onSpoilerShieldChange}
        />
        {summary.watched > 0 ? (
          <button type="button" className={styles.reset} onClick={onReset}>
            <Icon name="reset" size={14} />
            Borrar progreso
          </button>
        ) : null}
      </div>
    </section>
  );
}
