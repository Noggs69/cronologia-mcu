import { useId } from 'react';
import { type CharacterOption, characterLabel, type TitleFilters } from '../../logic/filtering';
import type { Phase, PhaseId, TitleType } from '../../types';
import { Icon } from '../ui/Icon';
import { ToggleChip } from '../ui/ToggleChip';
import styles from './FilterBar.module.css';

const TITLE_TYPES: readonly TitleType[] = ['movie', 'series', 'special'];
const TYPE_PLURALS: Record<TitleType, string> = {
  movie: 'Películas',
  series: 'Series',
  special: 'Especiales',
};

export interface FilterBarProps {
  filters: TitleFilters;
  /** `true` si hay algún filtro aplicado; muestra el botón de limpiar. */
  isActive: boolean;
  phases: readonly Phase[];
  characterOptions: readonly CharacterOption[];
  years: readonly number[];
  /** Títulos que superan los filtros y total, para el contador de resultados. */
  visibleCount: number;
  totalCount: number;
  onQueryChange: (query: string) => void;
  onTogglePhase: (phase: PhaseId) => void;
  onToggleType: (type: TitleType) => void;
  onCharacterChange: (characterId: string | null) => void;
  onYearChange: (year: number | null) => void;
  onReset: () => void;
}

/**
 * Buscador y filtros de la línea temporal: texto libre, fase, tipo, personaje y año.
 * El número de resultados se anuncia a los lectores de pantalla al cambiar.
 */
export function FilterBar({
  filters,
  isActive,
  phases,
  characterOptions,
  years,
  visibleCount,
  totalCount,
  onQueryChange,
  onTogglePhase,
  onToggleType,
  onCharacterChange,
  onYearChange,
  onReset,
}: FilterBarProps) {
  const id = useId();

  return (
    <div className={styles.bar} role="search" aria-label="Buscar y filtrar títulos">
      <div className={styles.searchField}>
        <label htmlFor={`${id}-q`} className="visually-hidden">
          Buscar por título, intérprete o personaje
        </label>
        <Icon name="search" className={styles.searchIcon} />
        <input
          id={`${id}-q`}
          className={styles.searchInput}
          type="search"
          placeholder="Buscar título, actor o personaje…"
          autoComplete="off"
          spellCheck={false}
          value={filters.query}
          onChange={(event) => {
            onQueryChange(event.target.value);
          }}
        />
      </div>

      <div className={styles.selects}>
        <label className={styles.selectField}>
          <span className={styles.selectLabel}>Personaje</span>
          <select
            className={styles.select}
            value={filters.characterId ?? ''}
            onChange={(event) => {
              onCharacterChange(event.target.value === '' ? null : event.target.value);
            }}
          >
            <option value="">Todos</option>
            {characterOptions.map(({ character, appearances }) => (
              <option key={character.id} value={character.id}>
                {characterLabel(character)} · {appearances}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.selectField}>
          <span className={styles.selectLabel}>Año de estreno</span>
          <select
            className={styles.select}
            value={filters.year === null ? '' : String(filters.year)}
            onChange={(event) => {
              onYearChange(event.target.value === '' ? null : Number(event.target.value));
            }}
          >
            <option value="">Todos</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.group} role="group" aria-labelledby={`${id}-phase`}>
        <span id={`${id}-phase`} className={styles.groupLabel}>
          Fase
        </span>
        <div className={styles.chips}>
          {phases.map((phase) => (
            <ToggleChip
              key={phase.id}
              label={phase.name}
              accent={phase.id}
              pressed={filters.phases.includes(phase.id)}
              onToggle={() => {
                onTogglePhase(phase.id);
              }}
            />
          ))}
        </div>
      </div>

      <div className={styles.group} role="group" aria-labelledby={`${id}-type`}>
        <span id={`${id}-type`} className={styles.groupLabel}>
          Tipo
        </span>
        <div className={styles.chips}>
          {TITLE_TYPES.map((type) => (
            <ToggleChip
              key={type}
              label={TYPE_PLURALS[type]}
              pressed={filters.types.includes(type)}
              onToggle={() => {
                onToggleType(type);
              }}
            />
          ))}
        </div>
      </div>

      <div className={styles.summary}>
        <p className={styles.count} role="status">
          {visibleCount === totalCount
            ? `${String(totalCount)} títulos`
            : `${String(visibleCount)} de ${String(totalCount)} títulos`}
        </p>
        {isActive ? (
          <button type="button" className={styles.reset} onClick={onReset}>
            <Icon name="close" size={14} />
            Quitar filtros
          </button>
        ) : null}
      </div>
    </div>
  );
}
