import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { FilterBar } from '../components/filters/FilterBar';
import { ProgressPanel } from '../components/progress/ProgressPanel';
import { SectionNav } from '../components/timeline/SectionNav';
import { TimelineSectionView } from '../components/timeline/TimelineSectionView';
import { TimelineSkeleton } from '../components/timeline/TimelineSkeleton';
import { TitleCard } from '../components/timeline/TitleCard';
import { SegmentedControl, type SegmentedOption } from '../components/ui/SegmentedControl';
import { StatusMessage } from '../components/ui/StatusMessage';
import { useActiveSection } from '../hooks/useActiveSection';
import { useCatalog } from '../hooks/useCatalog';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useFilters } from '../hooks/useFilters';
import { usePreferences } from '../hooks/usePreferences';
import { useProgress } from '../hooks/useProgress';
import { useTimeline } from '../hooks/useTimeline';
import { pickSurprise } from '../logic/progress';
import type { OrderMode } from '../logic/sorting';
import styles from './TimelinePage.module.css';

const ORDER_OPTIONS: readonly SegmentedOption<OrderMode>[] = [
  { value: 'chronological', label: 'Orden cronológico', hint: 'Como ocurre en la ficción' },
  { value: 'release', label: 'Orden de estreno', hint: 'Como llegó a las pantallas' },
];

/** Página principal: línea temporal por fases o etapas, con buscador, filtros y progreso. */
export function TimelinePage() {
  useDocumentTitle(null);
  const navigate = useNavigate();
  const { catalog, isLoading, error, retry, media } = useCatalog();
  const { orderMode, spoilerShield, setOrderMode, setSpoilerShield } = usePreferences();
  const { watched, toggle, reset } = useProgress();
  const filtersApi = useFilters();
  const { filters } = filtersApi;
  const view = useTimeline({ catalog, filters, orderMode, watched, spoilerShield });
  const reduceMotion = useReducedMotion();

  const navItems = useMemo(
    () =>
      view.sections.map(({ section }) => ({
        id: section.id,
        label: section.name,
        accent: section.accent,
      })),
    [view.sections],
  );
  const sectionIds = useMemo(() => navItems.map((item) => item.id), [navItems]);
  const activeId = useActiveSection(sectionIds);
  const activeAccent = navItems.find((item) => item.id === activeId)?.accent ?? 1;

  const handleSurprise = useCallback(() => {
    if (!catalog) return;
    const pick = pickSurprise(catalog.dataset.titles, watched);
    if (pick) void navigate(`/titulo/${pick.id}`);
  }, [catalog, watched, navigate]);

  const handleReset = useCallback(() => {
    if (window.confirm('¿Seguro que quieres borrar todo tu progreso?')) reset();
  }, [reset]);

  return (
    <div className={styles.page} data-accent={activeAccent}>
      <div className={styles.ambient} aria-hidden="true">
        <span className={styles.glowA} />
        <span className={styles.glowB} />
      </div>

      <div className={`container ${styles.hero}`}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>Guía interactiva · 2008 – 2026</p>
          <h1 className={styles.title}>
            Cronología del <span className={styles.titleAccent}>Universo Cinematográfico</span> de
            Marvel
          </h1>
          <p className={styles.lead}>
            Todas las películas, series y especiales en dos órdenes: tal como se estrenaron o tal
            como ocurren dentro de la historia. Cada ficha explica qué pasa, qué aporta a la saga y
            qué deja preparado.
          </p>
          <SegmentedControl
            legend="Orden de la línea temporal"
            options={ORDER_OPTIONS}
            value={orderMode}
            onChange={setOrderMode}
          />
        </div>
        {catalog ? (
          <ProgressPanel
            summary={view.summary}
            nextTitle={view.nextTitle}
            onSurprise={handleSurprise}
            spoilerShield={spoilerShield}
            onSpoilerShieldChange={setSpoilerShield}
            onReset={handleReset}
          />
        ) : null}
      </div>

      {error ? (
        <div className="container">
          <StatusMessage
            tone="error"
            title="No se ha podido cargar la cronología"
            action={{ label: 'Reintentar', onClick: retry }}
          >
            <p>{error.message}</p>
          </StatusMessage>
        </div>
      ) : null}

      {isLoading ? (
        <div className="container">
          <TimelineSkeleton />
        </div>
      ) : null}

      {catalog ? (
        <>
          {navItems.length > 0 ? (
            <SectionNav
              label={orderMode === 'release' ? 'Fases' : 'Etapas de la historia'}
              items={navItems}
              activeId={activeId}
            />
          ) : null}

          <div className={`container ${styles.content}`}>
            {media.error ? (
              <StatusMessage
                tone="error"
                compact
                title="No se han podido cargar las imágenes"
                action={{ label: 'Reintentar', onClick: media.retry }}
              >
                <p>{media.error.message} Puedes seguir usando la cronología sin pósters.</p>
              </StatusMessage>
            ) : null}
            {media.configured === false ? (
              <StatusMessage tone="info" compact title="Imágenes desactivadas">
                <p>
                  No hay credenciales de TMDB configuradas, así que se muestran carátulas
                  provisionales. El README explica cómo conseguir una clave gratuita.
                </p>
              </StatusMessage>
            ) : null}

            <FilterBar
              filters={filters}
              isActive={filtersApi.isActive}
              phases={catalog.dataset.phases}
              characterOptions={view.characterOptions}
              years={view.years}
              visibleCount={view.visibleCount}
              totalCount={view.totalCount}
              onQueryChange={filtersApi.setQuery}
              onTogglePhase={filtersApi.togglePhase}
              onToggleType={filtersApi.toggleType}
              onCharacterChange={filtersApi.setCharacter}
              onYearChange={filtersApi.setYear}
              onReset={filtersApi.reset}
            />

            {view.sections.length === 0 ? (
              <StatusMessage
                tone="empty"
                title="Ningún título coincide con esos filtros"
                action={{ label: 'Quitar filtros', onClick: filtersApi.reset }}
              >
                <p>Prueba con otro nombre o quita alguno de los filtros activos.</p>
              </StatusMessage>
            ) : null}

            {/* La clave fuerza la animación de entrada al cambiar de orden. */}
            <motion.div
              key={orderMode}
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.45, ease: 'easeOut' }}
            >
              {view.sections.map(({ section, progress, events, cards }, sectionIndex) => (
                <TimelineSectionView
                  key={section.id}
                  section={section}
                  position={sectionIndex + 1}
                  progress={progress}
                  events={events}
                >
                  {cards.map(({ title, date }, index) => (
                    <TitleCard
                      key={title.id}
                      title={title}
                      date={date}
                      index={index}
                      watched={watched.has(title.id)}
                      onToggleWatched={toggle}
                      mediaLoading={media.isLoading}
                    />
                  ))}
                </TimelineSectionView>
              ))}
            </motion.div>
          </div>
        </>
      ) : null}
    </div>
  );
}
