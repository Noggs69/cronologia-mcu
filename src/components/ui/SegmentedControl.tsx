import { motion } from 'motion/react';
import { useId } from 'react';
import styles from './SegmentedControl.module.css';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  /** Texto secundario bajo la etiqueta. */
  hint?: string;
}

export interface SegmentedControlProps<T extends string> {
  /** Nombre accesible del grupo. */
  legend: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Selector de una opción entre varias. Usa botones de radio nativos, así que se
 * maneja con las flechas del teclado y los lectores de pantalla lo anuncian como grupo.
 */
export function SegmentedControl<T extends string>({
  legend,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId();
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.options}>
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label key={option.value} className={styles.option} data-checked={checked}>
              <input
                className={styles.input}
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => {
                  onChange(option.value);
                }}
              />
              {checked ? (
                <motion.span
                  className={styles.thumb}
                  layoutId={`${name}-thumb`}
                  transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                />
              ) : null}
              <span className={styles.text}>
                <span className={styles.label}>{option.label}</span>
                {option.hint ? <span className={styles.hint}>{option.hint}</span> : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
