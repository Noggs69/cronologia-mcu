import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseDataset } from '../../src/data/parseDataset';
import type { Dataset } from '../../src/types';

/**
 * Lee el dataset del disco y lo valida con Zod.
 * @param path Ruta al JSON, relativa al directorio de trabajo.
 * @throws si el archivo no existe, no es JSON o no supera la validación.
 */
export async function loadDataset(path: string): Promise<Dataset> {
  const raw: unknown = JSON.parse(await readFile(resolve(path), 'utf8'));
  return parseDataset(raw);
}
