import { Link } from 'react-router';
import { characterLabel } from '../../logic/filtering';
import { releaseYear } from '../../logic/format';
import type { SelectionDetails } from '../../logic/graphSelection';
import type { LinkedConnection } from '../../logic/titleDetail';
import { ConnectionList } from '../title/ConnectionList';
import { ConnectionBadge } from '../ui/ConnectionBadge';
import { Icon } from '../ui/Icon';
import { SpoilerGuard } from '../ui/SpoilerGuard';
import styles from './GraphDetails.module.css';

export interface GraphDetailsProps {
  /** Selección actual ya resuelta; `null` muestra las instrucciones de uso. */
  details: SelectionDetails | null;
  /** Indica si la explicación entre dos títulos debe ocultarse por spoilers. */
  isHidden: (titleIds: readonly string[]) => boolean;
  onClear: () => void;
}

/**
 * Panel de detalle del mapa. Explica la conexión o el título seleccionado y
 * se anuncia a los lectores de pantalla cada vez que cambia.
 */
export function GraphDetails({ details, isHidden, onClear }: GraphDetailsProps) {
  return (
    <section className={styles.panel} aria-live="polite" aria-labelledby="detalle-titulo">
      {details === null ? (
        <>
          <h2 id="detalle-titulo" className={styles.heading}>
            Cómo usar el mapa
          </h2>
          <ul className={styles.help}>
            <li>Pulsa un título para destacar todo lo que lo conecta con otros.</li>
            <li>Pulsa una línea para leer en qué consiste esa conexión.</li>
            <li>Arrastra los nodos para reorganizarlos; rueda o pellizco para el zoom.</li>
            <li>Con teclado: Tab recorre los títulos, Intro selecciona y las flechas mueven.</li>
          </ul>
        </>
      ) : (
        <>
          <div className={styles.top}>
            <p className={styles.kicker}>
              {details.kind === 'title' ? 'Título seleccionado' : 'Conexión seleccionada'}
            </p>
            <button type="button" className={styles.clear} onClick={onClear}>
              <Icon name="close" size={14} />
              Quitar selección
            </button>
          </div>

          {details.kind === 'title' ? (
            <TitleDetails details={details} isHidden={isHidden} />
          ) : (
            <>
              <h2 id="detalle-titulo" className={styles.heading}>
                <Link to={`/titulo/${details.source.id}`}>{details.source.title}</Link>
                <Icon name="arrowRight" className={styles.arrow} />
                <span className="visually-hidden">conecta con</span>
                <Link to={`/titulo/${details.target.id}`}>{details.target.title}</Link>
              </h2>
              <ConnectionBadge type={details.connection.type} />
              <SpoilerGuard
                key={details.connection.id}
                hidden={isHidden([details.source.id, details.target.id])}
                subject="la explicación de esta conexión"
              >
                <p className={styles.explanation}>{details.connection.explanation}</p>
              </SpoilerGuard>
              {details.characters.length > 0 ? (
                <p className={styles.characters}>
                  <span className={styles.charactersLabel}>Personajes implicados: </span>
                  {details.characters.map(characterLabel).join(', ')}
                </p>
              ) : null}
            </>
          )}
        </>
      )}
    </section>
  );
}

function TitleDetails({
  details,
  isHidden,
}: {
  details: Extract<SelectionDetails, { kind: 'title' }>;
  isHidden: GraphDetailsProps['isHidden'];
}) {
  const { title, incoming, outgoing } = details;
  const hidden = ({ other }: LinkedConnection): boolean => isHidden([title.id, other.id]);
  return (
    <>
      <h2 id="detalle-titulo" className={styles.heading}>
        {title.title} <span className={styles.year}>({releaseYear(title)})</span>
      </h2>
      <Link to={`/titulo/${title.id}`} className={styles.open}>
        Abrir la ficha completa
        <Icon name="arrowRight" size={16} />
      </Link>
      {incoming.length === 0 && outgoing.length === 0 ? (
        <p className={styles.muted}>Sin conexiones visibles con los filtros actuales.</p>
      ) : null}
      {incoming.length > 0 ? (
        <div className={styles.group}>
          <h3 className={styles.subheading}>De dónde viene · {incoming.length}</h3>
          <ConnectionList key={title.id} items={incoming} direction="incoming" isHidden={hidden} />
        </div>
      ) : null}
      {outgoing.length > 0 ? (
        <div className={styles.group}>
          <h3 className={styles.subheading}>A dónde lleva · {outgoing.length}</h3>
          <ConnectionList key={title.id} items={outgoing} direction="outgoing" isHidden={hidden} />
        </div>
      ) : null}
    </>
  );
}
