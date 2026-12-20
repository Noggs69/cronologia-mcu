/**
 * Comprueba los tráilers del dataset contra el endpoint público oEmbed de YouTube.
 *
 * Para cada `trailerYoutubeId` verifica que el vídeo existe y que lo publica un
 * canal oficial del estudio. No necesita API key.
 *
 * Uso:
 *   npm run verify:trailers                  → revisa data/mcu.json
 *   npm run verify:trailers -- <id> [<id>]   → revisa IDs sueltos antes de añadirlos
 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { z } from 'zod';

/** Canales aceptados como fuente oficial de tráilers. */
const OFFICIAL_CHANNELS: readonly string[] = [
  'Marvel Entertainment',
  'Marvel Studios',
  'Marvel',
  'Marvel España',
  'Marvel Latinoamérica Oficial',
  'Marvel UK',
  'Sony Pictures Entertainment',
  'Sony Pictures España',
  'Spider-Man',
  'Disney Plus',
  'Disney+',
  'Disney+ España',
  '20th Century Studios',
  'Ryan Reynolds',
];

const oEmbedSchema = z.object({ title: z.string(), author_name: z.string() });
const datasetSchema = z.object({
  titles: z.array(z.object({ id: z.string(), trailerYoutubeId: z.string().nullable() })),
});

interface Candidate {
  label: string;
  youtubeId: string;
}

interface CheckResult extends Candidate {
  ok: boolean;
  detail: string;
}

async function check(candidate: Candidate): Promise<CheckResult> {
  const watchUrl = `https://www.youtube.com/watch?v=${candidate.youtubeId}`;
  const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      return { ...candidate, ok: false, detail: `HTTP ${String(response.status)}` };
    }
    const data = oEmbedSchema.parse(await response.json());
    const official = OFFICIAL_CHANNELS.includes(data.author_name);
    return {
      ...candidate,
      ok: official,
      detail: `${official ? '' : 'CANAL NO OFICIAL · '}${data.author_name} · ${data.title}`,
    };
  } catch (error) {
    return { ...candidate, ok: false, detail: error instanceof Error ? error.message : 'error' };
  }
}

async function loadCandidates(args: readonly string[]): Promise<Candidate[]> {
  if (args.length > 0) {
    return args.map((youtubeId) => ({ label: '(manual)', youtubeId }));
  }
  const raw: unknown = JSON.parse(await readFile(resolve('data/mcu.json'), 'utf8'));
  return datasetSchema
    .parse(raw)
    .titles.flatMap((title) =>
      title.trailerYoutubeId === null
        ? []
        : [{ label: title.id, youtubeId: title.trailerYoutubeId }],
    );
}

const candidates = await loadCandidates(process.argv.slice(2));
const results: CheckResult[] = [];
for (const candidate of candidates) {
  results.push(await check(candidate));
}

for (const result of results) {
  console.log(
    `${result.ok ? 'OK   ' : 'FALLO'} ${result.label.padEnd(44)} ${result.youtubeId}  ${result.detail}`,
  );
}

const failures = results.filter((result) => !result.ok).length;
console.log(`\n${String(results.length - failures)} correctos, ${String(failures)} con problemas.`);
process.exitCode = failures > 0 ? 1 : 0;
