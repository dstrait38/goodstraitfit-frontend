import type { ExerciseData } from '../../../lib/exerciseFields';
import styles from '../../../styles/ExerciseFields.module.css';

interface StretchFieldsProps {
  data: ExerciseData;
  onChange: (updates: Partial<ExerciseData>) => void;
}

/**
 * Stretch field group.
 * Fields: perSide, holdType
 * Note: Duration is handled by TimeFields category
 */
export default function StretchFields({ data, onChange }: StretchFieldsProps) {
  return (
    <>
      <div className={styles.checkboxGroup}>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            className={styles.checkbox}
            checked={data.perSide ?? false}
            onChange={(e) => onChange({ perSide: e.target.checked || null })}
          />
          <span>Each Side</span>
        </label>
      </div>
      <div className={styles.fieldRow}>
        <label className={styles.fieldLabel}>
          Hold Type
          <select
            className={styles.fieldSelect}
            value={data.holdType ?? ''}
            onChange={(e) => onChange({ holdType: (e.target.value as 'static' | 'dynamic' | 'pnf') || null })}
          >
            <option value="">-</option>
            <option value="static">Static</option>
            <option value="dynamic">Dynamic</option>
            <option value="pnf">PNF</option>
          </select>
        </label>
      </div>
    </>
  );
}
