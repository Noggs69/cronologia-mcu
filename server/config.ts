import { z } from 'zod';

/** Trata las variables vacías (`CLAVE=`) como no definidas. */
const optionalSecret = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().optional(),
);

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  HOST: z.string().default('0.0.0.0'),
  /** Token de lectura de la API v4 de TMDB (recomendado). */
  TMDB_ACCESS_TOKEN: optionalSecret,
  /** Clave de la API v3 de TMDB (alternativa al token). */
  TMDB_API_KEY: optionalSecret,
  TMDB_LANGUAGE: z.string().default('es-ES'),
  MEDIA_CACHE_TTL_HOURS: z.coerce.number().positive().default(24),
  DATASET_PATH: z.string().default('data/mcu.json'),
  STATIC_DIR: z.string().default('dist/client'),
});

/** Credenciales de TMDB: basta con una de las dos. */
export interface TmdbCredentials {
  accessToken?: string;
  apiKey?: string;
}

/** Configuración del servidor, ya validada. */
export interface AppConfig {
  port: number;
  host: string;
  /** `null` si no se ha configurado ninguna credencial. */
  tmdb: TmdbCredentials | null;
  tmdbLanguage: string;
  mediaCacheTtlMs: number;
  datasetPath: string;
  staticDir: string;
}

/**
 * Lee y valida la configuración a partir de variables de entorno.
 * @throws {z.ZodError} si alguna variable tiene un valor inválido.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.parse(env);
  const tmdb: TmdbCredentials | null =
    parsed.TMDB_ACCESS_TOKEN !== undefined
      ? { accessToken: parsed.TMDB_ACCESS_TOKEN }
      : parsed.TMDB_API_KEY !== undefined
        ? { apiKey: parsed.TMDB_API_KEY }
        : null;

  return {
    port: parsed.PORT,
    host: parsed.HOST,
    tmdb,
    tmdbLanguage: parsed.TMDB_LANGUAGE,
    mediaCacheTtlMs: parsed.MEDIA_CACHE_TTL_HOURS * 60 * 60 * 1000,
    datasetPath: parsed.DATASET_PATH,
    staticDir: parsed.STATIC_DIR,
  };
}
