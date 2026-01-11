import type { ExerciseData } from '../../../lib/exerciseFields';
import styles from '../../../styles/ExerciseFields.module.css';

interface LoadFieldsProps {
  data: ExerciseData;
  onChange: (updates: Partial<ExerciseData>) => void;
}

const weightUnits = ['lbs', 'kg', 'bodyweight', 'band'] as const;

/**
 * Load field group.
 * Fields: weight, weightUnit
 */
export default function LoadFields({ data, onChange }: LoadFieldsProps) {
  return (
    <div className={styles.fieldRow}>
      <label className={styles.fieldLabel}>
        Weight
        <input
          type="number"
          className={styles.fieldInput}
          value={data.weight ?? ''}
          onChange={(e) => onChange({ weight: e.target.value ? parseFloat(e.target.value) : null })}
          placeholder="e.g., 185"
          step="0.5"
          min="0"
        />
      </label>
      <label className={styles.fieldLabel}>
        Unit
        <select
          className={styles.fieldSelect}
          value={data.weightUnit || 'lbs'}
          onChange={(e) => onChange({ weightUnit: e.target.value as ExerciseData['weightUnit'] })}
        >
          {weightUnits.map((unit) => (
            <option key={unit} value={unit}>
              {unit === 'bodyweight' ? 'Bodyweight' : unit === 'band' ? 'Band' : unit}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
