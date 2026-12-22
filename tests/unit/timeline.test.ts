import { describe, expect, it } from 'vitest';
import { sortTitles } from '../../src/logic/sorting';
import {
  buildTimelineSections,
  concealTimelineSection,
  eraForEvent,
  indexPrimaryEvents,
  phaseCaption,
  sectionHasUnwatched,
  UNIVERSE_ERAS,
} from '../../src/logic/timeline';
import { loadRealDataset, makeTitle } from './helpers';

describe('sortTitles', () => {
  const a = makeTitle({ id: 'a', releaseDate: '2011-07-22', chronologicalOrder: 1 });
  const b = makeTitle({ id: 'b', releaseDate: '2008-05-02', chronologicalOrder: 3 });
  const c = makeTitle({ id: 'c', releaseDate: '2019-03-08', chronologicalOrder: 2 });

  it('ordena por fecha de estreno', () => {
    expect(sortTitles([a, b, c], 'release').map((title) => title.id)).toEqual(['b', 'a', 'c']);
  });

  it('ordena por cronología interna', () => {
    expect(sortTitles([a, b, c], 'chronological').map((title) => title.id)).toEqual([
      'a',
      'c',
      'b',
    ]);
  });

  it('desempata estrenos del mismo día con el orden interno', () => {
    const first = makeTitle({ id: 'x', releaseDate: '2020-01-01', chronologicalOrder: 9 });
    const second = makeTitle({ id: 'y', releaseDate: '2020-01-01', chronologicalOrder: 4 });
    expect(sortTitles([first, second], 'release').map((title) => title.id)).toEqual(['y', 'x']);
  });

  it('no modifica el array recibido', () => {
    const input = [a, b, c];
    sortTitles(input, 'release');
    expect(input.map((title) => title.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('orden dual sobre el dataset real', () => {
  const dataset = loadRealDataset();

  it('empieza por Iron Man en orden de estreno', () => {
    expect(sortTitles(dataset.titles, 'release')[0]?.id).toBe('iron-man');
  });

  it('coloca al Capitán América y a Capitana Marvel antes que Iron Man en orden interno', () => {
    const ids = sortTitles(dataset.titles, 'chronological').map((title) => title.id);
    expect(ids.indexOf('captain-america-the-first-avenger')).toBeLessThan(ids.indexOf('iron-man'));
    expect(ids.indexOf('captain-marvel')).toBeLessThan(ids.indexOf('iron-man'));
    expect(ids.indexOf('black-widow')).toBeLessThan(ids.indexOf('avengers-infinity-war'));
  });

  it('produce dos órdenes distintos con los mismos títulos', () => {
    const release = sortTitles(dataset.titles, 'release').map((title) => title.id);
    const chronological = sortTitles(dataset.titles, 'chronological').map((title) => title.id);
    expect(release).not.toEqual(chronological);
    expect([...release].sort()).toEqual([...chronological].sort());
  });
});

describe('eraForEvent', () => {
  it('asigna cada año a su etapa', () => {
    expect(eraForEvent({ universeYear: -1260, precision: 'exact' })).toBe('origins');
    expect(eraForEvent({ universeYear: 2007, precision: 'exact' })).toBe('origins');
    expect(eraForEvent({ universeYear: 2008, precision: 'approximate' })).toBe('heroes');
    expect(eraForEvent({ universeYear: 2012, precision: 'exact' })).toBe('heroes');
    expect(eraForEvent({ universeYear: 2018, precision: 'exact' })).toBe('blip');
    expect(eraForEvent({ universeYear: 2030, precision: 'approximate' })).toBe('convergence');
  });

  it('manda a «fuera del tiempo» lo que no tiene año', () => {
    expect(eraForEvent({ universeYear: null, precision: 'outside-time' })).toBe('outside');
  });
});

describe('buildTimelineSections', () => {
  const dataset = loadRealDataset();

  it('agrupa por fase en orden de estreno', () => {
    const sections = buildTimelineSections(dataset, dataset.titles, 'release');
    expect(sections.map((section) => section.name)).toEqual([
      'Fase 1',
      'Fase 2',
      'Fase 3',
      'Fase 4',
      'Fase 5',
      'Fase 6',
    ]);
    expect(sections[0]?.titles.map((title) => title.id)).toEqual([
      'iron-man',
      'the-incredible-hulk',
      'iron-man-2',
      'thor',
      'captain-america-the-first-avenger',
      'the-avengers',
    ]);
    expect(sections.every((section) => section.kind === 'phase')).toBe(true);
  });

  it('agrupa por etapa interna en orden cronológico', () => {
    const sections = buildTimelineSections(dataset, dataset.titles, 'chronological');
    expect(sections.map((section) => section.id)).toEqual(
      UNIVERSE_ERAS.map((era) => `etapa-${era.id}`),
    );
    const origins = sections[0];
    expect(origins?.titles.map((title) => title.id)).toEqual([
      'eyes-of-wakanda',
      'captain-america-the-first-avenger',
      'captain-marvel',
    ]);
    const outside = sections.at(-1);
    expect(outside?.titles.map((title) => title.id)).toContain('loki-t1');
    expect(outside?.titles.map((title) => title.id)).toContain('the-fantastic-four-first-steps');
  });

  it('reparte todos los títulos sin perder ni duplicar ninguno', () => {
    for (const mode of ['release', 'chronological'] as const) {
      const ids = buildTimelineSections(dataset, dataset.titles, mode).flatMap((section) =>
        section.titles.map((title) => title.id),
      );
      expect(ids.length).toBe(dataset.titles.length);
      expect(new Set(ids).size).toBe(dataset.titles.length);
    }
  });

  it('omite las secciones vacías y conserva el total sin filtrar', () => {
    const onlyThor = dataset.titles.filter((title) => title.id === 'thor');
    const sections = buildTimelineSections(dataset, onlyThor, 'release');
    expect(sections).toHaveLength(1);
    expect(sections[0]?.titles).toHaveLength(1);
    expect(sections[0]?.totalTitles).toBe(6);
  });

  it('oculta el nombre y el resumen de una etapa mientras quede algo sin ver', () => {
    const sections = buildTimelineSections(dataset, dataset.titles, 'chronological');
    const blip = sections.find((section) => section.id === 'etapa-blip');
    expect(blip).toBeDefined();
    if (!blip) return;
    expect(sectionHasUnwatched(blip, dataset, new Set())).toBe(true);
    expect(concealTimelineSection(blip)).toMatchObject({
      name: blip.caption,
      description: 'El resumen de esta etapa aparece cuando hayas visto sus títulos.',
    });
    const watched = new Set(dataset.titles.map((title) => title.id));
    expect(sectionHasUnwatched(blip, dataset, watched)).toBe(false);
  });

  it('adjunta a cada etapa solo los hechos de los títulos visibles', () => {
    const onlyAvengers = dataset.titles.filter((title) => title.id === 'the-avengers');
    const sections = buildTimelineSections(dataset, onlyAvengers, 'chronological');
    expect(sections[0]?.events.map((event) => event.titleId)).toEqual(['the-avengers']);
  });
});

describe('utilidades de la línea temporal', () => {
  const dataset = loadRealDataset();

  it('encuentra el hecho principal de cada título', () => {
    const primary = indexPrimaryEvents(dataset.timelineEvents);
    expect(primary.size).toBe(dataset.titles.length);
    expect(primary.get('the-avengers')?.universeYear).toBe(2012);
  });

  it('describe una fase cerrada y una en curso', () => {
    const [first] = dataset.phases;
    const last = dataset.phases.at(-1);
    if (!first || !last) throw new Error('Faltan fases');
    expect(phaseCaption(first)).toBe('2008 – 2012 · Saga del Infinito');
    expect(phaseCaption(last)).toBe('2025 – en curso · Saga del Multiverso');
  });
});
