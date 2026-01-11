import type { ExerciseData } from '../../../lib/exerciseFields';
import styles from '../../../styles/ExerciseFields.module.css';

interface DistanceFieldsProps {
  data: ExerciseData;
  onChange: (updates: Partial<ExerciseData>) => void;
}

const distanceUnits = ['miles', 'km', 'meters', 'yards'] as const;

/**
 * Distance field group.
 * Fields: distance, distanceUnit, targetPace
 */
export default function DistanceFields({ data, onChange }: DistanceFieldsProps) {
  return (
    <>
      <div className={styles.fieldRow}>
        <label className={styles.fieldLabel}>
          Distance
          <input
            type="number"
            className={styles.fieldInput}
            value={data.distance ?? ''}
            onChange={(e) => onChange({ distance: e.target.value ? parseFloat(e.target.value) : null })}
            placeholder="e.g., 5"
            step="0.1"
            min="0"
          />
        </label>
        <label className={styles.fieldLabel}>
          Unit
          <select
            className={styles.fieldSelect}
            value={data.distanceUnit || 'miles'}
            onChange={(e) => onChange({ distanceUnit: e.target.value as ExerciseData['distanceUnit'] })}
          >
            {distanceUnits.map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className={styles.fieldRow}>
        <label className={`${styles.fieldLabel} ${styles.fullWidth}`}>
          Target Pace
          <input
            type="text"
            className={styles.fieldInput}
            value={data.targetPace ?? ''}
            onChange={(e) => onChange({ targetPace: e.target.value || null })}
            placeholder="e.g., 8:30/mile"
          />
        </label>
      </div>
    </>
  );
}
