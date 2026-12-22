import { Link, useParams } from 'react-router';
import { CastList } from '../components/title/CastList';
import { ConnectionList } from '../components/title/ConnectionList';
import { EventList } from '../components/title/EventList';
import { PlotExplanationView } from '../components/title/PlotExplanationView';
import { TitleHero } from '../components/title/TitleHero';
import { TitlePager } from '../components/title/TitlePager';
import { TitleSkeleton } from '../components/title/TitleSkeleton';
import { Icon } from '../components/ui/Icon';
import { SpoilerGuard } from '../components/ui/SpoilerGuard';
import { StatusMessage } from '../components/ui/StatusMessage';
import { useCatalog } from '../hooks/useCatalog';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePreferences } from '../hooks/usePreferences';
import { useProgress } from '../hooks/useProgress';
import { useTitleDetail } from '../hooks/useTitleDetail';
import { isSpoilerHidden } from '../logic/progress';
import type { OrderMode } from '../logic/sorting';
import styles from './TitlePage.module.css';

const ORDER_NAMES: Record<OrderMode, string> = {
  release: 'orden de estreno',
  chronological: 'orden cronológico',
};

/** Ficha de un título: cabecera, sinopsis, explicación de la trama, reparto y conexiones. */
export function TitlePage() {
  const { id } = useParams();
  const { catalog, isLoading, error, retry, media } = useCatalog();
  const { orderMode, spoilerShield } = usePreferences();
  const { watched, toggle } = useProgress();
  const detail = useTitleDetail(catalog, id, orderMode);
  useDocumentTitle(detail?.title.title ?? (catalog ? 'Título no encontrado' : 'Cargando…'));

  if (error) {
    return (
      <div className={`container ${styles.state}`}>
        <StatusMessage
          tone="error"
          title="No se ha podido cargar la ficha"
          action={{ label: 'Reintentar', onClick: retry }}
        >
          <p>{error.message}</p>
        </StatusMessage>
      </div>
    );
  }

  if (isLoading || !catalog) return <TitleSkeleton />;

  if (!detail) {
    return (
      <div className={`container ${styles.state}`}>
        <StatusMessage tone="empty" title="No encontramos ese título">
          <p>
            Puede que el enlace esté mal escrito. <Link to="/">Volver a la línea temporal</Link>.
          </p>
        </StatusMessage>
      </div>
    );
  }

  const { title } = detail;
  const isWatched = watched.has(title.id);
  const hideOwnSpoilers = isSpoilerHidden(spoilerShield, watched, [title.id]);
  const orderName = ORDER_NAMES[orderMode];

  return (
    <article key={title.id} data-accent={title.phase}>
      <TitleHero
        title={title}
        phase={detail.phase}
        primaryEvent={detail.primaryEvent}
        positionLabel={`N.º ${String(detail.position)} de ${String(detail.total)} en ${orderName}`}
        watched={isWatched}
        onToggleWatched={() => {
          toggle(title.id);
        }}
        mediaLoading={media.isLoading}
        tmdbUrl={catalog.tmdbUrls.get(title.id) ?? null}
      />

      <div className={`container ${styles.body}`}>
        <div className={styles.main}>
          <section aria-labelledby="sinopsis">
            <h2 id="sinopsis" className={styles.heading}>
              De qué va
            </h2>
            <SpoilerGuard hidden={hideOwnSpoilers} subject="la sinopsis">
              <p className={styles.synopsis}>{title.synopsis}</p>
            </SpoilerGuard>
          </section>

          <section aria-labelledby="explicacion">
            <h2 id="explicacion" className={styles.heading}>
              La trama, explicada
            </h2>
            {title.plotExplanation ? (
              <SpoilerGuard hidden={hideOwnSpoilers} subject="la explicación de la trama">
                <PlotExplanationView explanation={title.plotExplanation} />
              </SpoilerGuard>
            ) : (
              <StatusMessage tone="info" compact title="Explicación en preparación">
                <p>
                  Esta ficha solo tiene los datos básicos. La explicación se añadirá en una próxima
                  actualización del dataset.
                </p>
              </StatusMessage>
            )}
          </section>

          {detail.events.length > 0 ? (
            <section aria-labelledby="hechos">
              <h2 id="hechos" className={styles.heading}>
                En la línea temporal del universo
              </h2>
              <SpoilerGuard hidden={hideOwnSpoilers} subject="los hechos de este título">
                <EventList events={detail.events} />
              </SpoilerGuard>
            </section>
          ) : null}

          <section aria-labelledby="reparto">
            <h2 id="reparto" className={styles.heading}>
              Reparto principal
            </h2>
            <CastList
              cast={detail.cast}
              photos={catalog.castPhotos.get(title.id)}
              loading={media.isLoading}
            />
          </section>
        </div>

        <aside className={styles.side} aria-labelledby="conexiones">
          <div className={styles.sideHead}>
            <h2 id="conexiones" className={styles.heading}>
              Conexiones
            </h2>
            <Link
              to={`/conexiones?titulo=${encodeURIComponent(title.id)}`}
              className={styles.mapLink}
            >
              <Icon name="graph" size={16} />
              Ver el mapa
            </Link>
          </div>

          {detail.incoming.length === 0 && detail.outgoing.length === 0 ? (
            <p className={styles.muted}>Este título todavía no tiene conexiones registradas.</p>
          ) : null}

          {detail.incoming.length > 0 ? (
            <section aria-labelledby="conexiones-antes">
              <h3 id="conexiones-antes" className={styles.subheading}>
                De dónde viene
              </h3>
              <ConnectionList
                items={detail.incoming}
                direction="incoming"
                isHidden={({ other }) =>
                  isSpoilerHidden(spoilerShield, watched, [title.id, other.id])
                }
              />
            </section>
          ) : null}

          {detail.outgoing.length > 0 ? (
            <section aria-labelledby="conexiones-despues">
              <h3 id="conexiones-despues" className={styles.subheading}>
                A dónde lleva
              </h3>
              <ConnectionList
                items={detail.outgoing}
                direction="outgoing"
                isHidden={({ other }) =>
                  isSpoilerHidden(spoilerShield, watched, [title.id, other.id])
                }
              />
            </section>
          ) : null}
        </aside>

        <div className={styles.pager}>
          <TitlePager previous={detail.previous} next={detail.next} orderName={orderName} />
        </div>
      </div>
    </article>
  );
}
