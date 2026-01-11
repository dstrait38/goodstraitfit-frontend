import type { ExerciseData } from '../../../lib/exerciseFields';
import styles from '../../../styles/ExerciseFields.module.css';

interface SetsRepsFieldsProps {
  data: ExerciseData;
  onChange: (updates: Partial<ExerciseData>) => void;
}

/**
 * Sets & Reps field group.
 * Fields: sets, reps, repsMax (for rep ranges like 8-12)
 */
export default function SetsRepsFields({ data, onChange }: SetsRepsFieldsProps) {
  return (
    <div className={styles.fieldRow}>
      <label className={styles.fieldLabel}>
        Sets
        <input
          type="number"
          className={styles.fieldInput}
          value={data.sets ?? ''}
          onChange={(e) => onChange({ sets: e.target.value ? parseInt(e.target.value, 10) : null })}
          placeholder="e.g., 3"
          min="1"
        />
      </label>
      <label className={styles.fieldLabel}>
        Reps
        <input
          type="number"
          className={styles.fieldInput}
          value={data.reps ?? ''}
          onChange={(e) => onChange({ reps: e.target.value ? parseInt(e.target.value, 10) : null })}
          placeholder="e.g., 10"
          min="1"
        />
      </label>
      <label className={styles.fieldLabel}>
        Max Reps
        <input
          type="number"
          className={styles.fieldInput}
          value={data.repsMax ?? ''}
          onChange={(e) => onChange({ repsMax: e.target.value ? parseInt(e.target.value, 10) : null })}
          placeholder="e.g., 12"
          min="1"
          title="For rep ranges like 8-12"
        />
      </label>
    </div>
  );
}
