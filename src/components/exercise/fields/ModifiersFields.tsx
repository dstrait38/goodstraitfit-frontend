import type { ExerciseData } from '../../../lib/exerciseFields';
import { parseDuration } from '../../../lib/exerciseFields';
import { formatDuration } from '../../../utils/durationUtils';
import styles from '../../../styles/ExerciseFields.module.css';

interface ModifiersFieldsProps {
  data: ExerciseData;
  onChange: (updates: Partial<ExerciseData>) => void;
}

/**
 * Modifiers field group.
 * Fields: unilateral, restBetweenSets, isDropSet, isWarmup
 * Note: isSupersetWith is excluded as it requires exercise selection UI
 */
export default function ModifiersFields({ data, onChange }: ModifiersFieldsProps) {
  const displayRestBetweenSets = data.restBetweenSets ? formatDuration(data.restBetweenSets) : '';

  const handleRestChange = (value: string) => {
    if (!value) {
      onChange({ restBetweenSets: null });
      return;
    }
    const parsed = parseDuration(value);
    if (parsed !== null) {
      onChange({ restBetweenSets: parsed });
    } else {
      const num = parseInt(value, 10);
      if (!isNaN(num)) {
        onChange({ restBetweenSets: num });
      }
    }
  };

  return (
    <>
      <div className={styles.fieldRow}>
        <label className={`${styles.fieldLabel} ${styles.fullWidth}`}>
          Rest Between Sets
          <input
            type="text"
            className={styles.fieldInput}
            value={displayRestBetweenSets}
            onChange={(e) => handleRestChange(e.target.value)}
            placeholder="e.g., 90s, 2m"
            title="Rest duration between sets"
          />
        </label>
      </div>
      <div className={styles.checkboxGroup}>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            className={styles.checkbox}
            checked={data.unilateral ?? false}
            onChange={(e) => onChange({ unilateral: e.target.checked || null })}
          />
          <span>Unilateral</span>
        </label>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            className={styles.checkbox}
            checked={data.isDropSet ?? false}
            onChange={(e) => onChange({ isDropSet: e.target.checked || null })}
          />
          <span>Drop Set</span>
        </label>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            className={styles.checkbox}
            checked={data.isWarmup ?? false}
            onChange={(e) => onChange({ isWarmup: e.target.checked || null })}
          />
          <span>Warm-up</span>
        </label>
      </div>
    </>
  );
}
