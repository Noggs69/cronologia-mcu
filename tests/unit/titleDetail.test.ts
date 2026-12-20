import { describe, expect, it } from 'vitest';
import { buildGraph, EMPTY_GRAPH_FILTERS } from '../../src/logic/graph';
import {
  describeSelection,
  highlightFor,
  listGraphCharacters,
  resolveConnections,
} from '../../src/logic/graphSelection';
import { indexPrimaryEvents, splitEraEvents, titleDateLabel } from '../../src/logic/timeline';
import { buildTitleDetail } from '../../src/logic/titleDetail';
import { loadRealDataset } from './helpers';

const dataset = loadRealDataset();

describe('buildTitleDetail', () => {
  it('devuelve null si el título no existe', () => {
    expect(buildTitleDetail(dataset, 'no-existe', 'release')).toBeNull();
  });

  it('reúne fase, reparto, hechos y conexiones', () => {
    const detail = buildTitleDetail(dataset, 'the-avengers', 'release');
    if (!detail) throw new Error('Falta la ficha');
    expect(detail.title.id).toBe('the-avengers');
    expect(detail.phase?.id).toBe(1);
    expect(detail.cast.length).toBe(detail.title.cast.length);
    expect(detail.cast.every((member) => member.character !== null)).toBe(true);
    expect(detail.primaryEvent?.titleId).toBe('the-avengers');
    expect(detail.events.length).toBeGreaterThan(0);
    expect(detail.incoming.map((item) => item.other.id)).toContain('iron-man');
    expect(detail.outgoing.map((item) => item.other.id)).toContain('avengers-age-of-ultron');
    expect(detail.incoming.every((item) => item.connection.target === 'the-avengers')).toBe(true);
  });

  it('calcula anterior y siguiente según el orden de estreno', () => {
    const first = buildTitleDetail(dataset, 'iron-man', 'release');
    expect(first?.previous).toBeNull();
    expect(first?.next?.id).toBe('the-incredible-hulk');
    expect(first?.position).toBe(1);
    expect(first?.total).toBe(dataset.titles.length);
  });

  it('cambia de vecinos en orden cronológico', () => {
    const release = buildTitleDetail(dataset, 'captain-marvel', 'release');
    const chronological = buildTitleDetail(dataset, 'captain-marvel', 'chronological');
    expect(chronological?.next?.id).toBe('iron-man');
    expect(release?.next?.id).not.toBe('iron-man');
    expect(chronological?.position).toBe(chronological?.title.chronologicalOrder);
  });

  it('el último título no tiene siguiente', () => {
    const ordered = [...dataset.titles].sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
    const last = ordered.at(-1);
    if (!last) throw new Error('Dataset vacío');
    expect(buildTitleDetail(dataset, last.id, 'release')?.next).toBeNull();
  });
});

describe('titleDateLabel', () => {
  const primary = indexPrimaryEvents(dataset.timelineEvents);
  const firstAvenger = dataset.titles.find(
    (title) => title.id === 'captain-america-the-first-avenger',
  );
  if (!firstAvenger) throw new Error('Falta el título');

  it('muestra la fecha de estreno en orden de estreno', () => {
    expect(titleDateLabel(firstAvenger, 'release', primary)).toEqual({
      prefix: 'Estreno',
      label: '22 de julio de 2011',
    });
  });

  it('muestra el año interno en orden cronológico', () => {
    const label = titleDateLabel(firstAvenger, 'chronological', primary);
    expect(label.prefix).toBe('Transcurre');
    expect(label.label).toContain('194');
  });

  it('recurre al estreno si no hay hecho principal', () => {
    expect(titleDateLabel(firstAvenger, 'chronological', new Map()).prefix).toBe('Estreno');
  });
});

describe('splitEraEvents', () => {
  const titlesById = new Map(dataset.titles.map((title) => [title.id, title]));
  const events = dataset.timelineEvents.filter((event) =>
    ['iron-man', 'thor'].includes(event.titleId),
  );

  it('muestra todo con el modo sin spoilers apagado', () => {
    const view = splitEraEvents(events, titlesById, false, new Set());
    expect(view.hiddenCount).toBe(0);
    expect(view.visible).toHaveLength(events.length);
    expect(view.visible[0]?.titleName).toMatch(/Iron Man|Thor/);
  });

  it('oculta los hechos de títulos sin ver', () => {
    const view = splitEraEvents(events, titlesById, true, new Set(['iron-man']));
    expect(view.visible.every(({ event }) => event.titleId === 'iron-man')).toBe(true);
    expect(view.hiddenCount).toBe(events.filter((event) => event.titleId === 'thor').length);
    expect(view.hiddenCount).toBeGreaterThan(0);
  });
});

describe('selección en el mapa', () => {
  const graph = buildGraph(dataset, EMPTY_GRAPH_FILTERS);

  it('resuelve los títulos de todas las conexiones', () => {
    const resolved = resolveConnections(graph);
    expect(resolved).toHaveLength(dataset.connections.length);
    expect(resolved.every((item) => item.source.id === item.connection.source)).toBe(true);
  });

  it('sin selección no destaca nada', () => {
    expect(highlightFor(graph, null)).toBeNull();
    expect(describeSelection(dataset, graph, null)).toBeNull();
  });

  it('un título destaca sus conexiones y sus vecinos', () => {
    const highlight = highlightFor(graph, { kind: 'title', id: 'the-avengers' });
    if (!highlight) throw new Error('Falta el resaltado');
    expect(highlight.titleIds.has('the-avengers')).toBe(true);
    expect(highlight.titleIds.has('iron-man')).toBe(true);
    expect(highlight.titleIds.has('black-panther')).toBe(false);
    expect(highlight.connectionIds.size).toBeGreaterThan(4);
  });

  it('una conexión destaca solo sus dos extremos', () => {
    const connection = dataset.connections[0];
    if (!connection) throw new Error('Sin conexiones');
    const highlight = highlightFor(graph, { kind: 'connection', id: connection.id });
    expect([...(highlight?.titleIds ?? [])].sort()).toEqual(
      [connection.source, connection.target].sort(),
    );
    expect([...(highlight?.connectionIds ?? [])]).toEqual([connection.id]);
  });

  it('describe la conexión seleccionada con sus personajes', () => {
    const details = describeSelection(dataset, graph, {
      kind: 'connection',
      id: 'iron-man--the-avengers',
    });
    if (details?.kind !== 'connection') throw new Error('Se esperaba una conexión');
    expect(details.source.id).toBe('iron-man');
    expect(details.target.id).toBe('the-avengers');
    expect(details.characters.map((character) => character.id)).toContain('nick-fury');
  });

  it('describe el título seleccionado con sus vínculos visibles', () => {
    const details = describeSelection(dataset, graph, { kind: 'title', id: 'the-avengers' });
    if (details?.kind !== 'title') throw new Error('Se esperaba un título');
    expect(details.incoming.length).toBeGreaterThan(2);
    expect(details.outgoing.length).toBeGreaterThan(1);
  });

  it('ignora una selección que los filtros han dejado fuera', () => {
    const phaseSix = buildGraph(dataset, { ...EMPTY_GRAPH_FILTERS, phases: [6] });
    const selection = { kind: 'title', id: 'iron-man' } as const;
    expect(highlightFor(phaseSix, selection)).toBeNull();
    expect(describeSelection(dataset, phaseSix, selection)).toBeNull();
  });

  it('ofrece solo personajes con conexiones, de más a menos', () => {
    const options = listGraphCharacters(dataset);
    expect(options.length).toBeGreaterThan(10);
    expect(options.every((option) => option.connections > 0)).toBe(true);
    const counts = options.map((option) => option.connections);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
  });
});
