import { formatDuration, parseDuration } from '../../../utils/durationUtils';
import styles from '../../../styles/SessionEditorModal.module.css';

interface StretchFieldsProps {
  data: {
    duration?: number | null;
    reps?: number | null;
    perSide?: boolean | null;
  };
  onChange: (field: string, value: unknown) => void;
}

export default function StretchFields({ data, onChange }: StretchFieldsProps) {
  // Determine if using reps or duration mode
  const useReps = data.reps != null && data.reps > 0;

  return (
    <>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Hold</label>
        <input
          type="text"
          className={styles.fieldInput}
          value={formatDuration(data.duration, 'seconds')}
          onChange={(e) => {
            onChange('duration', parseDuration(e.target.value));
            // Clear reps when duration is set
            if (parseDuration(e.target.value)) {
              onChange('reps', null);
            }
          }}
          placeholder=":30"
          style={{ width: 72, opacity: useReps ? 0.5 : 1 }}
        />
      </div>

      <span className={styles.separator}>or</span>

      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Reps</label>
        <input
          type="number"
          className={styles.fieldInput}
          value={data.reps ?? ''}
          onChange={(e) => {
            const val = e.target.value ? parseInt(e.target.value) : null;
            onChange('reps', val);
            // Clear duration when reps is set
            if (val) {
              onChange('duration', null);
            }
          }}
          placeholder="10"
          min={1}
          style={{ width: 60, opacity: !useReps && data.duration ? 0.5 : 1 }}
        />
      </div>

      <label className={styles.checkboxLabel}>
        <input
          type="checkbox"
          checked={data.perSide ?? false}
          onChange={(e) => onChange('perSide', e.target.checked)}
        />
        Each side
      </label>
    </>
  );
}
