import styles from '../../../styles/SessionEditorModal.module.css';

interface TimedMoreFieldsProps {
  data: {
    restBetweenRounds?: number | null;
    targetReps?: number | null;
    rpe?: number | null;
    equipment?: string | null;
    notes?: string | null;
  };
  onChange: (field: string, value: unknown) => void;
}

export default function TimedMoreFields({ data, onChange }: TimedMoreFieldsProps) {
  return (
    <>
      <div className={styles.moreField}>
        <label>Rest Between Rounds (sec)</label>
        <input
          type="number"
          value={data.restBetweenRounds ?? ''}
          onChange={(e) => onChange('restBetweenRounds', e.target.value ? parseInt(e.target.value) : undefined)}
          placeholder="e.g., 60"
        />
      </div>

      <div className={styles.moreField}>
        <label>Target Reps (for AMRAP)</label>
        <input
          type="number"
          value={data.targetReps ?? ''}
          onChange={(e) => onChange('targetReps', e.target.value ? parseInt(e.target.value) : undefined)}
          placeholder="e.g., 15"
        />
      </div>

      <div className={styles.moreField}>
        <label>RPE (1-10)</label>
        <input
          type="number"
          value={data.rpe ?? ''}
          onChange={(e) => onChange('rpe', e.target.value ? parseInt(e.target.value) : undefined)}
          placeholder="e.g., 8"
          min={1}
          max={10}
        />
      </div>

      <div className={styles.moreField}>
        <label>Equipment</label>
        <input
          type="text"
          value={data.equipment ?? ''}
          onChange={(e) => onChange('equipment', e.target.value || undefined)}
          placeholder="e.g., Kettlebell, Mat"
        />
      </div>

      <div className={`${styles.moreField} ${styles.fullWidth}`}>
        <label>Notes</label>
        <input
          type="text"
          value={data.notes ?? ''}
          onChange={(e) => onChange('notes', e.target.value || undefined)}
          placeholder="Any notes..."
        />
      </div>
    </>
  );
}
