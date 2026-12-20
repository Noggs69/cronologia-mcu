import { Handle, type Node, type NodeProps, Position } from '@xyflow/react';
import { formatTitleType, releaseYear } from '../../logic/format';
import type { Title } from '../../types';
import { Icon } from '../ui/Icon';
import styles from './flowNodes.module.css';

/** Nodo de un título dentro del mapa. */
export type TitleFlowNode = Node<
  { title: Title; watched: boolean; dimmed: boolean; selected: boolean },
  'title'
>;

/** Rótulo de columna con el nombre de una fase. */
export type PhaseFlowNode = Node<{ label: string; caption: string; accent: number }, 'phase'>;

export type FlowNode = TitleFlowNode | PhaseFlowNode;

/** Tarjeta de un título en el mapa: nombre, año y tipo, con el color de su fase. */
export function TitleNode({ data }: NodeProps<TitleFlowNode>) {
  const { title, watched, dimmed, selected } = data;
  return (
    <div
      className={styles.title}
      data-accent={title.phase}
      data-selected={selected}
      data-dimmed={dimmed}
      data-watched={watched}
    >
      <Handle
        type="target"
        position={Position.Left}
        className={styles.handle}
        isConnectable={false}
      />
      <p className={styles.name}>{title.title}</p>
      <p className={styles.meta}>
        {releaseYear(title)} · {formatTitleType(title.type)}
        {watched ? (
          <span className={styles.watched}>
            <Icon name="check" size={12} /> Visto
          </span>
        ) : null}
      </p>
      <Handle
        type="source"
        position={Position.Right}
        className={styles.handle}
        isConnectable={false}
      />
    </div>
  );
}

/** Rótulo no interactivo que encabeza la columna de una fase. */
export function PhaseNode({ data }: NodeProps<PhaseFlowNode>) {
  return (
    <div className={styles.phase} data-accent={data.accent}>
      <p className={styles.phaseLabel}>{data.label}</p>
      <p className={styles.phaseCaption}>{data.caption}</p>
    </div>
  );
}
