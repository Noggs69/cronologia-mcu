/** Naturaleza del vínculo entre dos títulos. */
export type ConnectionType =
  /** Una escena durante o tras los créditos anuncia el título de destino. */
  | 'post-credits'
  /** Un personaje del origen reaparece en el destino. */
  | 'returning-character'
  /** Lo ocurrido en el origen provoca directamente la trama del destino. */
  | 'direct-consequence'
  /** El origen deja planteado algo que el destino desarrolla. */
  | 'setup';

/** Relación dirigida entre dos títulos, con una explicación breve y original. */
export interface Connection {
  id: string;
  /** `Title.id` del título que prepara o causa. */
  source: string;
  /** `Title.id` del título que recoge el hilo. */
  target: string;
  type: ConnectionType;
  /** Personajes implicados; alimenta el filtro por personaje del grafo. */
  characterIds: string[];
  explanation: string;
}
