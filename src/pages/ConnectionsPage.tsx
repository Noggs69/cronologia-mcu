import { useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { ConnectionsGraph } from '../components/graph/ConnectionsGraph';
import { ConnectionTextList } from '../components/graph/ConnectionTextList';
import { GraphDetails } from '../components/graph/GraphDetails';
import { GraphFilterBar } from '../components/graph/GraphFilterBar';
import { Skeleton } from '../components/ui/Skeleton';
import { StatusMessage } from '../components/ui/StatusMessage';
import { useCatalog } from '../hooks/useCatalog';
import { useConnectionsGraph } from '../hooks/useConnectionsGraph';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePreferences } from '../hooks/usePreferences';
import { useProgress } from '../hooks/useProgress';
import { isSpoilerHidden } from '../logic/progress';
import styles from './ConnectionsPage.module.css';

/** Página del mapa de conexiones: filtros, grafo interactivo, detalle y lista en texto. */
export default function ConnectionsPage() {
  useDocumentTitle('Mapa de conexiones');
  const { catalog, isLoading, error, retry } = useCatalog();
  const { spoilerShield } = usePreferences();
  const { watched } = useProgress();
  const api = useConnectionsGraph(catalog);
  const { select, reset } = api;
  const [params] = useSearchParams();
  const requestedTitle = params.get('titulo');
  const focusTitleId =
    requestedTitle !== null && catalog?.titlesById.has(requestedTitle) ? requestedTitle : null;

  useEffect(() => {
    if (!catalog || focusTitleId === null) return;
    reset();
    select({ kind: 'title', id: focusTitleId });
  }, [catalog, focusTitleId, reset, select]);

  const isHidden = useCallback(
    (titleIds: readonly string[]) => isSpoilerHidden(spoilerShield, watched, titleIds),
    [spoilerShield, watched],
  );
  const clearSelection = useCallback(() => {
    select(null);
  }, [select]);

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Mapa interactivo</p>
        <h1 className={styles.title}>Cómo se conecta todo</h1>
        <p className={styles.lead}>
          Cada línea es un hilo que une dos títulos: una escena poscréditos, un personaje que
          vuelve, una consecuencia directa o algo que queda preparado para más adelante.
        </p>
      </header>

      {error ? (
        <StatusMessage
          tone="error"
          title="No se ha podido cargar el mapa"
          action={{ label: 'Reintentar', onClick: retry }}
        >
          <p>{error.message}</p>
        </StatusMessage>
      ) : null}

      {isLoading ? (
        <div className={styles.loading} role="status" aria-label="Cargando el mapa de conexiones">
          <Skeleton height="9rem" radius="var(--radius-lg)" />
          <Skeleton height="clamp(420px, 72dvh, 860px)" radius="var(--radius-lg)" />
        </div>
      ) : null}

      {catalog ? (
        <>
          <GraphFilterBar
            filters={api.filters}
            isFiltered={api.isFiltered}
            phases={catalog.dataset.phases}
            characterOptions={api.characterOptions}
            titleCount={api.graph.nodes.length}
            connectionCount={api.graph.edges.length}
            onCharacterChange={api.setCharacter}
            onTogglePhase={api.togglePhase}
            onToggleType={api.toggleType}
            onReset={api.reset}
          />

          {api.graph.nodes.length === 0 ? (
            <StatusMessage
              tone="empty"
              title="No hay nada que mostrar con esos filtros"
              action={{ label: 'Quitar filtros', onClick: api.reset }}
            />
          ) : (
            <div className={styles.workspace}>
              <ConnectionsGraph
                graph={api.graph}
                phases={catalog.dataset.phases}
                watched={watched}
                highlight={api.highlight}
                selectedTitleId={api.selection?.kind === 'title' ? api.selection.id : null}
                focusTitleId={focusTitleId}
                onSelect={select}
              />
              <GraphDetails details={api.details} isHidden={isHidden} onClear={clearSelection} />
            </div>
          )}

          <ConnectionTextList connections={api.connections} isHidden={isHidden} />
        </>
      ) : null}
    </div>
  );
}
