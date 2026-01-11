import styles from '../../../styles/SessionEditorModal.module.css';

interface StretchMoreFieldsProps {
  data: {
    holdType?: string | null;
    equipment?: string | null;
    notes?: string | null;
  };
  onChange: (field: string, value: unknown) => void;
}

export default function StretchMoreFields({ data, onChange }: StretchMoreFieldsProps) {
  return (
    <>
      <div className={styles.moreField}>
        <label>Hold Type</label>
        <select
          value={data.holdType ?? ''}
          onChange={(e) => onChange('holdType', e.target.value || undefined)}
        >
          <option value="">--</option>
          <option value="static">Static</option>
          <option value="dynamic">Dynamic</option>
          <option value="pnf">PNF</option>
        </select>
      </div>

      <div className={styles.moreField}>
        <label>Equipment</label>
        <input
          type="text"
          value={data.equipment ?? ''}
          onChange={(e) => onChange('equipment', e.target.value || undefined)}
          placeholder="e.g., Foam Roller, Band"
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
