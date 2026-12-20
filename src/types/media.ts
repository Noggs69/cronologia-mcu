/** Imágenes de un título, resueltas por el servidor a partir de TMDB. */
export interface TitleMedia {
  posterUrl: string | null;
  backdropUrl: string | null;
  /** Ficha del título en TMDB, para la atribución. */
  tmdbUrl: string | null;
  /** Fotos de perfil indexadas por el nombre del intérprete en el dataset. */
  castPhotos: Record<string, string>;
}

/** Respuesta de `GET /api/media`. */
export interface MediaResponse {
  /** `false` cuando el servidor no tiene credenciales de TMDB. */
  configured: boolean;
  /** Medios indexados por `Title.id`. Los títulos sin resultado no aparecen. */
  items: Record<string, TitleMedia>;
}

/** Cuerpo de error común a toda la API. */
export interface ApiErrorBody {
  error: string;
  message: string;
}
