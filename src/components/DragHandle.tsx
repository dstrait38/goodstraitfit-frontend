import type { DraggableAttributes } from '@dnd-kit/core';
import type { SyntheticListenerMap } from '@dnd-kit/core/dist/hooks/utilities';
import styles from '../styles/DragHandle.module.css';

interface DragHandleProps {
  listeners?: SyntheticListenerMap;
  attributes?: DraggableAttributes;
  className?: string;
}

export default function DragHandle({ listeners, attributes, className }: DragHandleProps) {
  return (
    <button
      type="button"
      className={`${styles.dragHandle} ${className || ''}`}
      {...listeners}
      {...attributes}
    >
      <div className={styles.dotGrid}>
        <div className={styles.dotRow}>
          <span className={styles.dot} />
          <span className={styles.dot} />
        </div>
        <div className={styles.dotRow}>
          <span className={styles.dot} />
          <span className={styles.dot} />
        </div>
        <div className={styles.dotRow}>
          <span className={styles.dot} />
          <span className={styles.dot} />
        </div>
      </div>
    </button>
  );
}
