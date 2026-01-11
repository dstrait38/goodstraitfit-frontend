import type { ExerciseData } from '../../../lib/exerciseFields';
import styles from '../../../styles/ExerciseFields.module.css';

interface IntensityFieldsProps {
  data: ExerciseData;
  onChange: (updates: Partial<ExerciseData>) => void;
}

/**
 * Intensity field group.
 * Fields: rpe, hrZone, watts, calories, percentOfMax
 */
export default function IntensityFields({ data, onChange }: IntensityFieldsProps) {
  return (
    <>
      <div className={styles.fieldRow}>
        <label className={styles.fieldLabel}>
          RPE (1-10)
          <input
            type="number"
            className={styles.fieldInput}
            value={data.rpe ?? ''}
            onChange={(e) => onChange({ rpe: e.target.value ? parseInt(e.target.value, 10) : null })}
            placeholder="e.g., 8"
            min="1"
            max="10"
            title="Rate of Perceived Exertion"
          />
        </label>
        <label className={styles.fieldLabel}>
          HR Zone (1-5)
          <input
            type="number"
            className={styles.fieldInput}
            value={data.hrZone ?? ''}
            onChange={(e) => onChange({ hrZone: e.target.value ? parseInt(e.target.value, 10) : null })}
            placeholder="e.g., 3"
            min="1"
            max="5"
            title="Target heart rate zone"
          />
        </label>
      </div>
      <div className={styles.fieldRow}>
        <label className={styles.fieldLabel}>
          Watts
          <input
            type="number"
            className={styles.fieldInput}
            value={data.watts ?? ''}
            onChange={(e) => onChange({ watts: e.target.value ? parseInt(e.target.value, 10) : null })}
            placeholder="e.g., 200"
            min="0"
            title="Power output (cycling, rowing)"
          />
        </label>
        <label className={styles.fieldLabel}>
          Calories
          <input
            type="number"
            className={styles.fieldInput}
            value={data.calories ?? ''}
            onChange={(e) => onChange({ calories: e.target.value ? parseInt(e.target.value, 10) : null })}
            placeholder="e.g., 500"
            min="0"
            title="Target calories to burn"
          />
        </label>
      </div>
      <div className={styles.fieldRow}>
        <label className={styles.fieldLabel}>
          % of Max
          <input
            type="number"
            className={styles.fieldInput}
            value={data.percentOfMax ?? ''}
            onChange={(e) => onChange({ percentOfMax: e.target.value ? parseInt(e.target.value, 10) : null })}
            placeholder="e.g., 75"
            min="1"
            max="100"
            title="Percentage of 1RM or max effort"
          />
        </label>
      </div>
    </>
  );
}
