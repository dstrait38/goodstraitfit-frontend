import styles from '../../../styles/SessionEditorModal.module.css';

interface CardioMoreFieldsProps {
  data: {
    hrZone?: number | null;
    watts?: number | null;
    calories?: number | null;
    elevation?: number | null;
    strokeRate?: number | null;
    equipment?: string | null;
    notes?: string | null;
  };
  onChange: (field: string, value: unknown) => void;
}

export default function CardioMoreFields({ data, onChange }: CardioMoreFieldsProps) {
  return (
    <>
      <div className={styles.moreField}>
        <label>HR Zone (1-5)</label>
        <select
          value={data.hrZone ?? ''}
          onChange={(e) => onChange('hrZone', e.target.value ? parseInt(e.target.value) : undefined)}
        >
          <option value="">--</option>
          <option value="1">Zone 1 (Recovery)</option>
          <option value="2">Zone 2 (Endurance)</option>
          <option value="3">Zone 3 (Tempo)</option>
          <option value="4">Zone 4 (Threshold)</option>
          <option value="5">Zone 5 (VO2 Max)</option>
        </select>
      </div>

      <div className={styles.moreField}>
        <label>Watts</label>
        <input
          type="number"
          value={data.watts ?? ''}
          onChange={(e) => onChange('watts', e.target.value ? parseInt(e.target.value) : undefined)}
          placeholder="e.g., 200"
        />
      </div>

      <div className={styles.moreField}>
        <label>Calories</label>
        <input
          type="number"
          value={data.calories ?? ''}
          onChange={(e) => onChange('calories', e.target.value ? parseInt(e.target.value) : undefined)}
          placeholder="e.g., 400"
        />
      </div>

      <div className={styles.moreField}>
        <label>Elevation (ft)</label>
        <input
          type="number"
          value={data.elevation ?? ''}
          onChange={(e) => onChange('elevation', e.target.value ? parseInt(e.target.value) : undefined)}
          placeholder="e.g., 500"
        />
      </div>

      <div className={styles.moreField}>
        <label>Stroke Rate (for rowing/swim)</label>
        <input
          type="number"
          value={data.strokeRate ?? ''}
          onChange={(e) => onChange('strokeRate', e.target.value ? parseInt(e.target.value) : undefined)}
          placeholder="e.g., 24"
        />
      </div>

      <div className={styles.moreField}>
        <label>Equipment</label>
        <input
          type="text"
          value={data.equipment ?? ''}
          onChange={(e) => onChange('equipment', e.target.value || undefined)}
          placeholder="e.g., Treadmill, Road Bike"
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
