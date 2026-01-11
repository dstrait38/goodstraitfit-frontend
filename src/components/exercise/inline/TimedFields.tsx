import { formatDuration, parseDuration } from '../../../utils/durationUtils';
import styles from '../../../styles/SessionEditorModal.module.css';
import UnitDropdown from './UnitDropdown';

interface TimedFieldsProps {
  data: {
    rounds?: number | null;
    duration?: number | null;
    weight?: number | null;
    weightUnit?: string | null;
  };
  onChange: (field: string, value: unknown) => void;
}

export default function TimedFields({ data, onChange }: TimedFieldsProps) {
  return (
    <>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Rounds</label>
        <input
          type="number"
          className={styles.fieldInput}
          value={data.rounds ?? ''}
          onChange={(e) => onChange('rounds', e.target.value ? parseInt(e.target.value, 10) : null)}
          placeholder="3"
          min={1}
        />
      </div>

      <span className={styles.separator}>&times;</span>

      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Duration</label>
        <input
          type="text"
          className={styles.fieldInput}
          value={formatDuration(data.duration, 'flexible')}
          onChange={(e) => onChange('duration', parseDuration(e.target.value))}
          placeholder=":60"
          style={{ width: 72 }}
        />
      </div>

      <span className={styles.separator}>@</span>

      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Weight</label>
        <input
          type="number"
          className={styles.fieldInput}
          value={data.weight ?? ''}
          onChange={(e) => onChange('weight', e.target.value ? parseFloat(e.target.value) : null)}
          placeholder="--"
          min={0}
          step={5}
        />
      </div>

      <UnitDropdown
        value={data.weightUnit || 'lbs'}
        options={['lbs', 'kg']}
        onChange={(value) => onChange('weightUnit', value)}
      />
    </>
  );
}
