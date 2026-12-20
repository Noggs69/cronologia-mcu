import {
  Background,
  BackgroundVariant,
  Controls,
  type Edge,
  MarkerType,
  MiniMap,
  ReactFlow,
  type ReactFlowInstance,
  useNodesState,
  type XYPosition,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatTitleType, releaseYear } from '../../logic/format';
import { COLUMN_WIDTH, CONNECTION_TYPE_LABELS, type GraphModel } from '../../logic/graph';
import type { GraphHighlight, GraphSelection } from '../../logic/graphSelection';
import { phaseCaption } from '../../logic/timeline';
import type { Phase } from '../../types';
import { CONNECTION_COLORS } from '../ui/connectionStyle';
import { type FlowNode, PhaseNode, TitleNode } from './flowNodes';
import styles from './ConnectionsGraph.module.css';

/** Tipos de nodo registrados en React Flow. Debe ser una referencia estable. */
const NODE_TYPES = { title: TitleNode, phase: PhaseNode };

/** Altura a la que se colocan los rótulos de fase, por encima de la primera fila. */
const PHASE_LABEL_Y = -130;

/** Colores de fase para el minimapa (SVG): mismos valores que `--accent-1` a `--accent-6`. */
const ACCENT_HEX = ['#ff6b6b', '#ffab4d', '#b99cff', '#4dd6c8', '#86dc6c', '#6fb0ff'];

const minimapColor = (node: FlowNode): string =>
  node.type === 'title' ? (ACCENT_HEX[node.data.title.phase - 1] ?? '#969bad') : 'transparent';

export interface ConnectionsGraphProps {
  /** Nodos y aristas visibles con los filtros actuales. */
  graph: GraphModel;
  /** Fases del dataset, para rotular las columnas. */
  phases: readonly Phase[];
  /** Ids de los títulos vistos. */
  watched: ReadonlySet<string>;
  /** Elementos a destacar; el resto se atenúa. `null` = nada seleccionado. */
  highlight: GraphHighlight | null;
  /** Título marcado en el mapa, si la selección es un título. */
  selectedTitleId: string | null;
  /** Título al que hay que encuadrar al abrir el mapa desde una ficha. */
  focusTitleId: string | null;
  onSelect: (selection: GraphSelection | null) => void;
}

/**
 * Mapa interactivo de conexiones entre títulos, construido con React Flow.
 * Los nodos se pueden arrastrar, el lienzo admite zoom y desplazamiento, y al
 * seleccionar un título o una línea se destacan sus vínculos. Los nodos también
 * se recorren con Tab y se mueven con las flechas del teclado.
 */
export function ConnectionsGraph({
  graph,
  phases,
  watched,
  highlight,
  selectedTitleId,
  focusTitleId,
  onSelect,
}: ConnectionsGraphProps) {
  const reducedMotion = useReducedMotion() ?? false;
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>([]);
  const instanceRef = useRef<ReactFlowInstance<FlowNode, Edge> | null>(null);
  /** Posiciones elegidas por el usuario; sobreviven a los cambios de filtro. */
  const draggedRef = useRef(new Map<string, XYPosition>());
  const visibleKeyRef = useRef<string | null>(null);
  const focusedRef = useRef<string | null>(null);
  const [flowReady, setFlowReady] = useState(false);

  // Reconstruye los nodos cuando cambian los filtros, respetando lo que se haya arrastrado.
  useEffect(() => {
    const visiblePhases = new Set(graph.nodes.map((node) => node.title.phase));
    const phaseNodes = phases
      .filter((phase) => visiblePhases.has(phase.id))
      .map((phase): FlowNode => ({
        id: `fase-${String(phase.id)}`,
        type: 'phase',
        position: { x: (phase.id - 1) * COLUMN_WIDTH, y: PHASE_LABEL_Y },
        data: { label: phase.name, caption: phaseCaption(phase), accent: phase.id },
        draggable: false,
        selectable: false,
        focusable: false,
      }));
    const titleNodes = graph.nodes.map(({ title, position }): FlowNode => ({
      id: title.id,
      type: 'title',
      position: draggedRef.current.get(title.id) ?? position,
      data: { title, watched: false, dimmed: false, selected: false },
      ariaLabel: `${title.title}, ${formatTitleType(title.type).toLowerCase()} de ${String(releaseYear(title))}`,
    }));
    setNodes([...phaseNodes, ...titleNodes]);

    // Solo se reencuadra cuando cambia el conjunto de títulos visibles (al filtrar),
    // no en el primer pintado ni cuando llegan las imágenes.
    const visibleKey = graph.nodes.map((node) => node.title.id).join('|');
    const previousKey = visibleKeyRef.current;
    visibleKeyRef.current = visibleKey;
    if (previousKey === null || previousKey === visibleKey) return;

    const frame = requestAnimationFrame(() => {
      void instanceRef.current?.fitView({
        padding: 0.12,
        maxZoom: 1,
        duration: reducedMotion ? 0 : 500,
      });
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [graph, phases, setNodes, reducedMotion]);

  const displayNodes = useMemo(
    () =>
      nodes.map((node): FlowNode => {
        if (node.type !== 'title') return node;
        const isWatched = watched.has(node.id);
        const dimmed = highlight !== null && !highlight.titleIds.has(node.id);
        const selected = selectedTitleId === node.id;
        if (
          node.data.watched === isWatched &&
          node.data.dimmed === dimmed &&
          node.data.selected === selected
        ) {
          return node;
        }
        return { ...node, data: { ...node.data, watched: isWatched, dimmed, selected } };
      }),
    [nodes, watched, highlight, selectedTitleId],
  );

  // Al llegar desde una ficha, encuadra el título y las películas con las que se conecta.
  useEffect(() => {
    if (!flowReady || !focusTitleId || focusedRef.current === focusTitleId) return;
    if (!highlight?.titleIds.has(focusTitleId)) return;
    if (!nodes.some((node) => node.id === focusTitleId)) return;
    focusedRef.current = focusTitleId;
    const frame = requestAnimationFrame(() => {
      void instanceRef.current?.fitView({
        nodes: [...highlight.titleIds].map((id) => ({ id })),
        padding: 0.22,
        maxZoom: 1,
        duration: reducedMotion ? 0 : 500,
      });
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [flowReady, focusTitleId, highlight, nodes, reducedMotion]);

  const edges = useMemo(() => {
    const titles = new Map(graph.nodes.map((node) => [node.title.id, node.title.title]));
    return graph.edges.map((connection): Edge => {
      const active = highlight?.connectionIds.has(connection.id) ?? false;
      const dimmed = highlight !== null && !active;
      const color = CONNECTION_COLORS[connection.type];
      return {
        id: connection.id,
        source: connection.source,
        target: connection.target,
        style: {
          stroke: color,
          strokeWidth: active ? 3 : 1.6,
          opacity: dimmed ? 0.1 : active ? 1 : 0.6,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color, width: 18, height: 18 },
        animated: active && !reducedMotion,
        zIndex: active ? 10 : 0,
        interactionWidth: 24,
        ariaLabel: `${CONNECTION_TYPE_LABELS[connection.type]}: de ${titles.get(connection.source) ?? ''} a ${titles.get(connection.target) ?? ''}`,
      };
    });
  }, [graph, highlight, reducedMotion]);

  const handleSelectionChange = useCallback(
    ({ nodes: selected }: { nodes: FlowNode[] }) => {
      const node = selected.find((candidate) => candidate.type === 'title');
      if (node) onSelect({ kind: 'title', id: node.id });
    },
    [onSelect],
  );

  return (
    <div className={styles.canvas}>
      <ReactFlow
        nodes={displayNodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        onNodesChange={onNodesChange}
        onInit={(instance) => {
          instanceRef.current = instance;
          setFlowReady(true);
        }}
        onNodeDragStop={(_event, node) => {
          draggedRef.current.set(node.id, node.position);
        }}
        onNodeClick={(_event, node) => {
          if (node.type === 'title') onSelect({ kind: 'title', id: node.id });
        }}
        onEdgeClick={(_event, edge) => {
          onSelect({ kind: 'connection', id: edge.id });
        }}
        onPaneClick={() => {
          onSelect(null);
        }}
        onSelectionChange={handleSelectionChange}
        defaultViewport={{ x: 32, y: 150, zoom: 0.62 }}
        minZoom={0.12}
        maxZoom={1.8}
        nodesConnectable={false}
        edgesFocusable={false}
        deleteKeyCode={null}
        forceColorMode="dark"
        onlyRenderVisibleElements
      >
        <Background variant={BackgroundVariant.Dots} gap={28} size={1.4} color="#2a2f42" />
        <Controls showInteractive={false} position="bottom-left" />
        <MiniMap
          className={styles.minimap}
          pannable
          zoomable
          ariaLabel="Minimapa del mapa de conexiones"
          bgColor="#0d0f17"
          maskColor="rgb(7 8 13 / 70%)"
          nodeStrokeWidth={0}
          nodeColor={minimapColor}
        />
      </ReactFlow>
    </div>
  );
}
