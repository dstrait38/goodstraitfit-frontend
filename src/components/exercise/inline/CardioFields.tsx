import { formatDuration, parseDuration } from '../../../utils/durationUtils';
import styles from '../../../styles/SessionEditorModal.module.css';
import UnitDropdown from './UnitDropdown';

interface CardioFieldsProps {
  data: {
    distance?: number | null;
    distanceUnit?: string | null;
    duration?: number | null;
    pace?: string | null;
  };
  onChange: (field: string, value: unknown) => void;
}

export default function CardioFields({ data, onChange }: CardioFieldsProps) {
  return (
    <>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Distance</label>
        <input
          type="number"
          className={styles.fieldInput}
          value={data.distance ?? ''}
          onChange={(e) => onChange('distance', e.target.value ? parseFloat(e.target.value) : null)}
          placeholder="5"
          min={0}
          step={0.1}
        />
      </div>

      <UnitDropdown
        value={data.distanceUnit || 'mi'}
        options={['mi', 'km', 'm']}
        onChange={(value) => onChange('distanceUnit', value)}
      />

      <div className={styles.divider} />

      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Time</label>
        <input
          type="text"
          className={styles.fieldInput}
          value={formatDuration(data.duration, 'minutes')}
          onChange={(e) => onChange('duration', parseDuration(e.target.value))}
          placeholder="45:00"
          style={{ width: 80 }}
        />
      </div>

      <div className={styles.divider} />

      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Pace</label>
        <input
          type="text"
          className={styles.fieldInput}
          value={data.pace || ''}
          onChange={(e) => onChange('pace', e.target.value || null)}
          placeholder="8:00"
          style={{ width: 80 }}
        />
      </div>
      <span className={styles.fieldLabel} style={{ paddingBottom: 12 }}>/{data.distanceUnit || 'mi'}</span>
    </>
  );
}
