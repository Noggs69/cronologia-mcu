/** Personaje del universo, referenciado desde repartos y conexiones. */
export interface Character {
  /** Slug estable, por ejemplo `tony-stark`. */
  id: string;
  /** Nombre civil o principal. */
  name: string;
  /** Nombre de héroe o villano, si lo tiene. */
  alias: string | null;
}
