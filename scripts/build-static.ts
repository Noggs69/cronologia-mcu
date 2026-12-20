/**
 * Completa la versión estática de la aplicación, pensada para Cloudflare Pages
 * (o cualquier alojamiento de archivos estáticos, sin servidor Node).
 *
 * Después de `vite build --mode static`, este script:
 *   1. valida `data/mcu.json` con Zod;
 *   2. consulta TMDB con la credencial del entorno y resuelve pósters y fondos;
 *   3. escribe `data/dataset.json`, `data/media.json` y `_headers` en la carpeta de salida.
 *
 * La credencial solo se usa aquí, al compilar: en los archivos generados no aparece,
 * solo las URL públicas de las imágenes.
 *
 * Uso:
 *   npm run build:static
 */
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { loadConfig } from '../server/config';
import { loadDataset } from '../server/services/datasetLoader';
import { createTmdbClient, TmdbError } from '../server/services/tmdbClient';
import { buildStaticFiles, resolveStaticMedia } from '../server/staticExport';

// En local la credencial viene de `.env`; en Cloudflare, de las variables del proyecto.
if (existsSync('.env')) process.loadEnvFile('.env');

const outDir = resolve(process.argv[2] ?? 'dist/static');

function describe(error: unknown): string {
  if (error instanceof TmdbError && (error.status === 401 || error.status === 403)) {
    return 'TMDB ha rechazado la credencial. Revisa TMDB_ACCESS_TOKEN o TMDB_API_KEY.';
  }
  return error instanceof Error ? error.message : String(error);
}

try {
  if (!existsSync(resolve(outDir, 'index.html'))) {
    throw new Error(`No hay una compilación del cliente en ${outDir}. Usa «npm run build:static».`);
  }

  const config = loadConfig();
  const dataset = await loadDataset(config.datasetPath);
  const client = config.tmdb
    ? createTmdbClient({ credentials: config.tmdb, language: config.tmdbLanguage })
    : null;

  const { media, failed, notFound } = await resolveStaticMedia({ dataset, client });
  if (failed.length > 0) {
    throw new Error(
      `TMDB no ha respondido para ${String(failed.length)} títulos (${failed.join(', ')}). ` +
        'Vuelve a lanzar la compilación.',
    );
  }

  const files = buildStaticFiles(dataset, media);
  for (const [path, contents] of Object.entries(files)) {
    const target = resolve(outDir, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, contents);
  }

  const total = dataset.titles.length;
  if (!media.configured) {
    console.warn(
      'AVISO: no hay credenciales de TMDB, así que el sitio se publicará sin pósters. ' +
        'Define TMDB_ACCESS_TOKEN y vuelve a compilar.',
    );
  } else {
    console.log(
      `Imágenes resueltas: ${String(Object.keys(media.items).length)} de ${String(total)}.`,
    );
    if (notFound.length > 0) {
      console.warn(`AVISO: TMDB no tiene ficha para: ${notFound.join(', ')}.`);
    }
  }
  console.log(`Sitio estático listo en ${outDir} (${String(total)} títulos).`);
} catch (error) {
  console.error(`No se ha podido generar el sitio estático: ${describe(error)}`);
  process.exit(1);
}
