import type { ExerciseData } from '../../../lib/exerciseFields';
import styles from '../../../styles/ExerciseFields.module.css';

interface TempoFieldsProps {
  data: ExerciseData;
  onChange: (updates: Partial<ExerciseData>) => void;
}

/**
 * Tempo field group.
 * Fields: tempoDown, tempoPause, tempoUp, tempoHold
 * Common tempo notation: 3/1/2/0 = 3s down, 1s pause, 2s up, 0s hold
 */
export default function TempoFields({ data, onChange }: TempoFieldsProps) {
  return (
    <div className={styles.fieldRow}>
      <label className={styles.fieldLabel}>
        Down (sec)
        <input
          type="number"
          className={styles.fieldInput}
          value={data.tempoDown ?? ''}
          onChange={(e) => onChange({ tempoDown: e.target.value ? parseInt(e.target.value, 10) : null })}
          placeholder="3"
          min="0"
          title="Eccentric/lowering phase"
        />
      </label>
      <label className={styles.fieldLabel}>
        Pause (sec)
        <input
          type="number"
          className={styles.fieldInput}
          value={data.tempoPause ?? ''}
          onChange={(e) => onChange({ tempoPause: e.target.value ? parseInt(e.target.value, 10) : null })}
          placeholder="0"
          min="0"
          title="Pause at bottom"
        />
      </label>
      <label className={styles.fieldLabel}>
        Up (sec)
        <input
          type="number"
          className={styles.fieldInput}
          value={data.tempoUp ?? ''}
          onChange={(e) => onChange({ tempoUp: e.target.value ? parseInt(e.target.value, 10) : null })}
          placeholder="1"
          min="0"
          title="Concentric/lifting phase"
        />
      </label>
      <label className={styles.fieldLabel}>
        Hold (sec)
        <input
          type="number"
          className={styles.fieldInput}
          value={data.tempoHold ?? ''}
          onChange={(e) => onChange({ tempoHold: e.target.value ? parseInt(e.target.value, 10) : null })}
          placeholder="0"
          min="0"
          title="Hold at top"
        />
      </label>
    </div>
  );
}
