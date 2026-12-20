import { useId } from 'react';
import { CONNECTION_TYPE_LABELS, CONNECTION_TYPES, type GraphFilters } from '../../logic/graph';
import type { GraphCharacterOption } from '../../logic/graphSelection';
import type { ConnectionType, Phase, PhaseId } from '../../types';
import { CONNECTION_COLORS } from '../ui/connectionStyle';
import { Icon } from '../ui/Icon';
import { ToggleChip } from '../ui/ToggleChip';
import styles from './GraphFilterBar.module.css';

export interface GraphFilterBarProps {
  filters: GraphFilters;
  isFiltered: boolean;
  phases: readonly Phase[];
  characterOptions: readonly GraphCharacterOption[];
  /** Número de títulos y conexiones visibles, para el resumen. */
  titleCount: number;
  connectionCount: number;
  onCharacterChange: (characterId: string | null) => void;
  onTogglePhase: (phase: PhaseId) => void;
  onToggleType: (type: ConnectionType) => void;
  onReset: () => void;
}

/**
 * Filtros del mapa de conexiones: personaje, fase y tipo de vínculo.
 * Los botones de tipo sirven además de leyenda de colores.
 */
export function GraphFilterBar({
  filters,
  isFiltered,
  phases,
  characterOptions,
  titleCount,
  connectionCount,
  onCharacterChange,
  onTogglePhase,
  onToggleType,
  onReset,
}: GraphFilterBarProps) {
  const id = useId();
  return (
    <div className={styles.bar} role="group" aria-label="Filtros del mapa">
      <label className={styles.field}>
        <span className={styles.label}>Personaje</span>
        <select
          className={styles.select}
          value={filters.characterId ?? ''}
          onChange={(event) => {
            onCharacterChange(event.target.value === '' ? null : event.target.value);
          }}
        >
          <option value="">Todos los personajes</option>
          {characterOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label} · {option.connections}
            </option>
          ))}
        </select>
      </label>

      <div className={styles.field} role="group" aria-labelledby={`${id}-phase`}>
        <span id={`${id}-phase`} className={styles.label}>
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

      <div className={styles.field} role="group" aria-labelledby={`${id}-type`}>
        <span id={`${id}-type`} className={styles.label}>
          Tipo de conexión
        </span>
        <div className={styles.chips}>
          {CONNECTION_TYPES.map((type) => (
            <ToggleChip
              key={type}
              label={CONNECTION_TYPE_LABELS[type]}
              color={CONNECTION_COLORS[type]}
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
          {titleCount} títulos · {connectionCount} conexiones
        </p>
        {isFiltered ? (
          <button type="button" className={styles.reset} onClick={onReset}>
            <Icon name="close" size={14} />
            Quitar filtros
          </button>
        ) : null}
      </div>
    </div>
  );
}
