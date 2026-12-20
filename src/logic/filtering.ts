import type { Character, PhaseId, Title, TitleType } from '../types';
import { releaseYear } from './format';
import { normalizeText } from './text';

/** Criterios del buscador y los filtros de la línea temporal. */
export interface TitleFilters {
  /** Texto libre: busca en títulos, intérpretes y personajes. */
  query: string;
  /** Fases admitidas; vacío = todas. */
  phases: PhaseId[];
  /** Tipos admitidos; vacío = todos. */
  types: TitleType[];
  /** Personaje que debe aparecer en el reparto. */
  characterId: string | null;
  /** Año de estreno exacto. */
  year: number | null;
}

/** Estado inicial: ningún filtro aplicado. */
export const EMPTY_FILTERS: TitleFilters = {
  query: '',
  phases: [],
  types: [],
  characterId: null,
  year: null,
};

/** Indica si hay algún criterio activo. */
export function hasActiveFilters(filters: TitleFilters): boolean {
  return (
    filters.query.trim() !== '' ||
    filters.phases.length > 0 ||
    filters.types.length > 0 ||
    filters.characterId !== null ||
    filters.year !== null
  );
}

/** Añade el valor si no está y lo quita si ya estaba. No modifica el array original. */
export function toggleValue<T>(values: readonly T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

/** Texto normalizado contra el que se compara la búsqueda de un título. */
function searchableText(title: Title, characters: ReadonlyMap<string, Character>): string {
  const cast = title.cast.flatMap((member) => {
    const character = characters.get(member.characterId);
    return [member.actor, character?.name ?? '', character?.alias ?? ''];
  });
  return normalizeText([title.title, title.originalTitle, ...cast].join(' '));
}

/**
 * Aplica todos los filtros a la vez (se combinan con «y»).
 * La búsqueda ignora mayúsculas y tildes, y exige que aparezcan todas las palabras.
 */
export function filterTitles(
  titles: readonly Title[],
  filters: TitleFilters,
  characters: ReadonlyMap<string, Character>,
): Title[] {
  const words = normalizeText(filters.query).split(' ').filter(Boolean);

  return titles.filter((title) => {
    if (filters.phases.length > 0 && !filters.phases.includes(title.phase)) return false;
    if (filters.types.length > 0 && !filters.types.includes(title.type)) return false;
    if (filters.year !== null && releaseYear(title) !== filters.year) return false;
    if (
      filters.characterId !== null &&
      !title.cast.some((member) => member.characterId === filters.characterId)
    ) {
      return false;
    }
    if (words.length === 0) return true;
    const haystack = searchableText(title, characters);
    return words.every((word) => haystack.includes(word));
  });
}

/** Personaje junto al número de títulos en los que aparece. */
export interface CharacterOption {
  character: Character;
  appearances: number;
}

/**
 * Personajes que merece la pena ofrecer como filtro: los que aparecen en el reparto
 * de al menos `minAppearances` títulos, ordenados de más a menos apariciones.
 */
export function listCharacterOptions(
  titles: readonly Title[],
  characters: readonly Character[],
  minAppearances = 2,
): CharacterOption[] {
  const counts = new Map<string, number>();
  for (const title of titles) {
    for (const id of new Set(title.cast.map((member) => member.characterId))) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return characters
    .map((character) => ({ character, appearances: counts.get(character.id) ?? 0 }))
    .filter((option) => option.appearances >= minAppearances)
    .sort(
      (a, b) =>
        b.appearances - a.appearances || a.character.name.localeCompare(b.character.name, 'es'),
    );
}

/** Años con al menos un estreno, de más antiguo a más reciente. */
export function listReleaseYears(titles: readonly Title[]): number[] {
  return [...new Set(titles.map(releaseYear))].sort((a, b) => a - b);
}

/** Nombre de un personaje con su alias entre paréntesis, si lo tiene. */
export function characterLabel(character: Character): string {
  return character.alias === null ? character.name : `${character.name} (${character.alias})`;
}
