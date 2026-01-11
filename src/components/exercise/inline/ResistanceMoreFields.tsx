import styles from '../../../styles/SessionEditorModal.module.css';

interface ResistanceMoreFieldsProps {
  data: {
    restBetweenSets?: number | null;
    rpe?: number | null;
    tempoDown?: number | null;
    tempoHold?: number | null;
    tempoUp?: number | null;
    equipment?: string | null;
    notes?: string | null;
  };
  onChange: (field: string, value: unknown) => void;
}

export default function ResistanceMoreFields({ data, onChange }: ResistanceMoreFieldsProps) {
  return (
    <>
      <div className={styles.moreField}>
        <label>Rest Between Sets (sec)</label>
        <input
          type="number"
          value={data.restBetweenSets ?? ''}
          onChange={(e) => onChange('restBetweenSets', e.target.value ? parseInt(e.target.value) : undefined)}
          placeholder="e.g., 90"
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
        <label>Tempo (down/hold/up)</label>
        <input
          type="text"
          value={
            data.tempoDown || data.tempoHold || data.tempoUp
              ? `${data.tempoDown || 0}/${data.tempoHold || 0}/${data.tempoUp || 0}`
              : ''
          }
          onChange={(e) => {
            const parts = e.target.value.split('/');
            if (parts.length === 3) {
              onChange('tempoDown', parseInt(parts[0]) || undefined);
              onChange('tempoHold', parseInt(parts[1]) || undefined);
              onChange('tempoUp', parseInt(parts[2]) || undefined);
            }
          }}
          placeholder="e.g., 3/1/2"
        />
      </div>

      <div className={`${styles.moreField} ${styles.fullWidth}`}>
        <label>Equipment</label>
        <input
          type="text"
          value={data.equipment ?? ''}
          onChange={(e) => onChange('equipment', e.target.value || undefined)}
          placeholder="e.g., Barbell, Squat Rack"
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
