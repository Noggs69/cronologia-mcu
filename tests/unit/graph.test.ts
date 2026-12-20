import { describe, expect, it } from 'vitest';
import {
  buildGraph,
  computeLayout,
  CONNECTION_TYPE_LABELS,
  CONNECTION_TYPES,
  connectionsOf,
  EMPTY_GRAPH_FILTERS,
  filterConnections,
} from '../../src/logic/graph';
import { loadRealDataset } from './helpers';

const dataset = loadRealDataset();

describe('computeLayout', () => {
  const layout = computeLayout(dataset.titles);

  it('da una posición a cada título', () => {
    expect(layout.size).toBe(dataset.titles.length);
  });

  it('no superpone dos nodos', () => {
    const keys = [...layout.values()].map(
      (position) => `${String(position.x)},${String(position.y)}`,
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('coloca las fases de izquierda a derecha', () => {
    const ironMan = layout.get('iron-man');
    const endgame = layout.get('avengers-endgame');
    const doomsday = layout.get('avengers-doomsday');
    if (!ironMan || !endgame || !doomsday) throw new Error('Faltan posiciones');
    expect(ironMan.x).toBeLessThan(endgame.x);
    expect(endgame.x).toBeLessThan(doomsday.x);
  });

  it('es determinista', () => {
    expect([...computeLayout(dataset.titles)]).toEqual([...layout]);
  });
});

describe('buildGraph', () => {
  it('muestra todos los títulos y conexiones sin filtros', () => {
    const graph = buildGraph(dataset, EMPTY_GRAPH_FILTERS);
    expect(graph.nodes).toHaveLength(dataset.titles.length);
    expect(graph.edges).toHaveLength(dataset.connections.length);
  });

  it('filtra por fase y descarta conexiones que salen de ella', () => {
    const graph = buildGraph(dataset, { ...EMPTY_GRAPH_FILTERS, phases: [1] });
    expect(graph.nodes).toHaveLength(6);
    const visible = new Set(graph.nodes.map((node) => node.title.id));
    expect(graph.edges.length).toBeGreaterThan(0);
    for (const edge of graph.edges) {
      expect(visible.has(edge.source)).toBe(true);
      expect(visible.has(edge.target)).toBe(true);
    }
  });

  it('filtra por personaje: solo sus conexiones y sus títulos', () => {
    const graph = buildGraph(dataset, { ...EMPTY_GRAPH_FILTERS, characterId: 'loki' });
    expect(graph.edges.length).toBeGreaterThan(3);
    expect(graph.edges.every((edge) => edge.characterIds.includes('loki'))).toBe(true);
    const nodeIds = graph.nodes.map((node) => node.title.id);
    expect(nodeIds).toEqual(expect.arrayContaining(['thor', 'the-avengers', 'loki-t1', 'loki-t2']));
    expect(nodeIds).not.toContain('black-panther');
  });

  it('filtra por tipo de conexión', () => {
    const edges = filterConnections(dataset, { ...EMPTY_GRAPH_FILTERS, types: ['post-credits'] });
    expect(edges.length).toBeGreaterThan(10);
    expect(edges.every((edge) => edge.type === 'post-credits')).toBe(true);
  });

  it('mantiene la posición de los nodos al filtrar', () => {
    const full = buildGraph(dataset, EMPTY_GRAPH_FILTERS);
    const filtered = buildGraph(dataset, { ...EMPTY_GRAPH_FILTERS, characterId: 'thor' });
    const positions = new Map(full.nodes.map((node) => [node.title.id, node.position]));
    for (const node of filtered.nodes) {
      expect(node.position).toEqual(positions.get(node.title.id));
    }
  });
});

describe('connectionsOf', () => {
  it('separa conexiones entrantes y salientes', () => {
    const { incoming, outgoing } = connectionsOf(dataset.connections, 'the-avengers');
    expect(incoming.map((connection) => connection.source)).toEqual(
      expect.arrayContaining(['iron-man', 'thor', 'captain-america-the-first-avenger']),
    );
    expect(outgoing.map((connection) => connection.target)).toEqual(
      expect.arrayContaining(['iron-man-3', 'avengers-age-of-ultron']),
    );
    expect(incoming.every((connection) => connection.target === 'the-avengers')).toBe(true);
  });
});

describe('etiquetas de conexión', () => {
  it('cubre todos los tipos', () => {
    expect([...CONNECTION_TYPES].sort()).toEqual(Object.keys(CONNECTION_TYPE_LABELS).sort());
    const used = new Set(dataset.connections.map((connection) => connection.type));
    expect(used.size).toBe(CONNECTION_TYPES.length);
  });
});
