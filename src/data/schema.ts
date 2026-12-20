import { z } from 'zod';
import type {
  CastMember,
  Character,
  Connection,
  Dataset,
  MediaResponse,
  OfficialLink,
  Phase,
  PlotExplanation,
  TimelineEvent,
  Title,
  TitleMedia,
} from '../types';

/*
 * Cada esquema se anota con `z.ZodType<Interfaz>`: si la interfaz de `src/types`
 * y su validación dejan de coincidir, el proyecto no compila.
 */

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Debe ser un slug en minúsculas separado por guiones');
const text = z.string().trim().min(1, 'No puede estar vacío');
const isoDate = z.iso.date('Debe tener formato AAAA-MM-DD');
const httpsUrl = z.url({ protocol: /^https$/, error: 'Debe ser una URL https' });
const youtubeId = z.string().regex(/^[A-Za-z0-9_-]{11}$/, 'Un id de YouTube tiene 11 caracteres');

export const phaseSchema: z.ZodType<Phase> = z.strictObject({
  id: z.literal([1, 2, 3, 4, 5, 6]),
  name: text,
  saga: z.enum(['infinity', 'multiverse']),
  startYear: z.int().min(2008),
  endYear: z.int().min(2008).nullable(),
  description: text,
});

export const characterSchema: z.ZodType<Character> = z.strictObject({
  id: slug,
  name: text,
  alias: text.nullable(),
});

const castMemberSchema: z.ZodType<CastMember> = z.strictObject({
  actor: text,
  characterId: slug,
});

const officialLinkSchema: z.ZodType<OfficialLink> = z.strictObject({
  kind: z.enum(['marvel', 'disneyplus']),
  url: httpsUrl,
});

const plotExplanationSchema: z.ZodType<PlotExplanation> = z.strictObject({
  whatHappens: text,
  roleInSaga: text,
  setsUp: text,
});

export const titleSchema: z.ZodType<Title> = z.strictObject({
  id: slug,
  title: text,
  originalTitle: text,
  type: z.enum(['movie', 'series', 'special']),
  phase: z.literal([1, 2, 3, 4, 5, 6]),
  status: z.enum(['complete', 'pending']),
  releaseDate: isoDate,
  runtimeMinutes: z.int().positive().nullable(),
  episodes: z.int().positive().nullable(),
  season: z.int().positive().nullable(),
  chronologicalOrder: z.int().positive(),
  cast: z.array(castMemberSchema),
  tmdb: z.strictObject({
    id: z.int().positive().nullable(),
    mediaType: z.enum(['movie', 'tv']),
  }),
  posterUrl: httpsUrl.nullable(),
  backdropUrl: httpsUrl.nullable(),
  trailerYoutubeId: youtubeId.nullable(),
  officialLinks: z.array(officialLinkSchema),
  synopsis: text,
  plotExplanation: plotExplanationSchema.nullable(),
});

/** Los ids de conexión unen origen y destino con un guion doble: `origen--destino`. */
const connectionId = z
  .string()
  .regex(/^[a-z0-9]+(?:-+[a-z0-9]+)*$/, 'Debe tener la forma origen--destino');

export const connectionSchema: z.ZodType<Connection> = z.strictObject({
  id: connectionId,
  source: slug,
  target: slug,
  type: z.enum(['post-credits', 'returning-character', 'direct-consequence', 'setup']),
  characterIds: z.array(slug),
  explanation: text,
});

export const timelineEventSchema: z.ZodType<TimelineEvent> = z.strictObject({
  id: slug,
  titleId: slug,
  label: text,
  description: text,
  universeYear: z.int().nullable(),
  precision: z.enum(['exact', 'approximate', 'outside-time']),
  isPrimary: z.boolean(),
  order: z.int().positive(),
});

type Issue = (path: (string | number)[], message: string) => void;

/** Devuelve los valores que aparecen más de una vez. */
function duplicates<T>(values: readonly T[]): T[] {
  const seen = new Set<T>();
  const repeated = new Set<T>();
  for (const value of values) {
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return [...repeated];
}

function checkUnique(values: readonly (string | number)[], path: string, issue: Issue): void {
  for (const value of duplicates(values)) {
    issue([path], `Valor duplicado: ${String(value)}`);
  }
}

/** Reglas que dependen de varias partes del dataset a la vez. */
function checkIntegrity(dataset: Dataset, issue: Issue): void {
  const phases = new Map(dataset.phases.map((phase) => [phase.id, phase]));
  const characterIds = new Set(dataset.characters.map((character) => character.id));
  const titleIds = new Set(dataset.titles.map((title) => title.id));

  checkUnique(
    dataset.phases.map((phase) => phase.id),
    'phases',
    issue,
  );
  checkUnique(
    dataset.characters.map((character) => character.id),
    'characters',
    issue,
  );
  checkUnique(
    dataset.titles.map((title) => title.id),
    'titles',
    issue,
  );
  checkUnique(
    dataset.titles.map((title) => title.chronologicalOrder),
    'titles.chronologicalOrder',
    issue,
  );
  checkUnique(
    dataset.connections.map((connection) => connection.id),
    'connections',
    issue,
  );
  checkUnique(
    dataset.timelineEvents.map((event) => event.id),
    'timelineEvents',
    issue,
  );
  checkUnique(
    dataset.timelineEvents.map((event) => event.order),
    'timelineEvents.order',
    issue,
  );

  dataset.titles.forEach((title, index) => {
    const path = ['titles', index];
    const phase = phases.get(title.phase);
    const year = Number(title.releaseDate.slice(0, 4));
    if (!phase) {
      issue([...path, 'phase'], `La fase ${String(title.phase)} no existe`);
    } else if (year < phase.startYear || (phase.endYear !== null && year > phase.endYear)) {
      issue([...path, 'releaseDate'], `${title.id} se estrena fuera de los años de ${phase.name}`);
    }
    title.cast.forEach((member, castIndex) => {
      if (!characterIds.has(member.characterId)) {
        issue([...path, 'cast', castIndex], `Personaje desconocido: ${member.characterId}`);
      }
    });
    if (title.status === 'complete' && title.plotExplanation === null) {
      issue([...path, 'plotExplanation'], `${title.id} está completo pero no tiene explicación`);
    }
    if (title.status === 'pending' && title.plotExplanation !== null) {
      issue([...path, 'status'], `${title.id} tiene explicación: debería estar completo`);
    }
    if (title.type === 'series' && title.episodes === null) {
      issue([...path, 'episodes'], `${title.id} es una serie y necesita número de episodios`);
    }
    if (title.type !== 'series' && title.episodes !== null) {
      issue([...path, 'episodes'], `${title.id} no es una serie: episodes debe ser null`);
    }
  });

  dataset.connections.forEach((connection, index) => {
    const path = ['connections', index];
    if (!titleIds.has(connection.source)) {
      issue([...path, 'source'], `Título desconocido: ${connection.source}`);
    }
    if (!titleIds.has(connection.target)) {
      issue([...path, 'target'], `Título desconocido: ${connection.target}`);
    }
    if (connection.source === connection.target) {
      issue(path, `${connection.id} conecta un título consigo mismo`);
    }
    connection.characterIds.forEach((characterId, characterIndex) => {
      if (!characterIds.has(characterId)) {
        issue([...path, 'characterIds', characterIndex], `Personaje desconocido: ${characterId}`);
      }
    });
  });

  const primaryCount = new Map<string, number>();
  dataset.timelineEvents.forEach((event, index) => {
    const path = ['timelineEvents', index];
    if (!titleIds.has(event.titleId)) {
      issue([...path, 'titleId'], `Título desconocido: ${event.titleId}`);
    }
    if ((event.precision === 'outside-time') !== (event.universeYear === null)) {
      issue(
        [...path, 'universeYear'],
        `${event.id}: universeYear debe ser null solo cuando la precisión es outside-time`,
      );
    }
    if (event.isPrimary) {
      primaryCount.set(event.titleId, (primaryCount.get(event.titleId) ?? 0) + 1);
    }
  });
  dataset.titles.forEach((title, index) => {
    if (primaryCount.get(title.id) !== 1) {
      issue(
        ['titles', index],
        `${title.id} necesita exactamente un hecho principal en timelineEvents`,
      );
    }
  });
}

const datasetShape: z.ZodType<Dataset> = z.strictObject({
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Debe ser una versión semántica'),
  updatedAt: isoDate,
  phases: z.array(phaseSchema).min(1),
  characters: z.array(characterSchema).min(1),
  titles: z.array(titleSchema).min(1),
  connections: z.array(connectionSchema),
  timelineEvents: z.array(timelineEventSchema),
});

/** Esquema completo de `data/mcu.json`, con comprobaciones de integridad referencial. */
export const datasetSchema: z.ZodType<Dataset> = datasetShape.superRefine((dataset, context) => {
  checkIntegrity(dataset, (path, message) => {
    context.addIssue({ code: 'custom', path, message });
  });
});

const titleMediaSchema: z.ZodType<TitleMedia> = z.object({
  posterUrl: httpsUrl.nullable(),
  backdropUrl: httpsUrl.nullable(),
  tmdbUrl: httpsUrl.nullable(),
  // Las respuestas antiguas pueden no traer fotos: el reparto sigue mostrándose sin ellas.
  castPhotos: z.record(z.string(), httpsUrl).default({}),
});

/** Esquema de la respuesta de `GET /api/media`. */
export const mediaResponseSchema: z.ZodType<MediaResponse> = z.object({
  configured: z.boolean(),
  items: z.record(z.string(), titleMediaSchema),
});
