import type { Character } from './character';
import type { Connection } from './connection';
import type { Phase } from './phase';
import type { TimelineEvent } from './timeline';
import type { Title } from './title';

/** Contenido completo de `data/mcu.json`. */
export interface Dataset {
  /** Versión editorial del dataset. */
  version: string;
  /** Fecha de la última revisión, formato `AAAA-MM-DD`. */
  updatedAt: string;
  phases: Phase[];
  characters: Character[];
  titles: Title[];
  connections: Connection[];
  timelineEvents: TimelineEvent[];
}
