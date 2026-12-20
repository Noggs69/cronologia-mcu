import type { PlotExplanation } from '../../types';
import styles from './PlotExplanationView.module.css';

export interface PlotExplanationViewProps {
  explanation: PlotExplanation;
}

const PARTS: readonly { key: keyof PlotExplanation; heading: string }[] = [
  { key: 'whatHappens', heading: 'Qué ocurre' },
  { key: 'roleInSaga', heading: 'Su papel en la saga' },
  { key: 'setsUp', heading: 'Qué deja preparado' },
];

/** Explicación de la trama en tres bloques: qué ocurre, su papel en la saga y qué prepara. */
export function PlotExplanationView({ explanation }: PlotExplanationViewProps) {
  return (
    <div className={styles.parts}>
      {PARTS.map(({ key, heading }, index) => (
        <section key={key} className={styles.part}>
          <h3 className={styles.heading}>
            <span className={styles.step} aria-hidden="true">
              {index + 1}
            </span>
            {heading}
          </h3>
          <p className={styles.text}>{explanation[key]}</p>
        </section>
      ))}
    </div>
  );
}
