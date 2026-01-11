import type { ExerciseData } from '../../../lib/exerciseFields';
import { parseDuration } from '../../../lib/exerciseFields';
import { formatDuration } from '../../../utils/durationUtils';
import styles from '../../../styles/ExerciseFields.module.css';

interface IntervalsFieldsProps {
  data: ExerciseData;
  onChange: (updates: Partial<ExerciseData>) => void;
}

/**
 * Intervals field group.
 * Fields: workDuration, restDuration
 * For interval training like Tabata, HIIT, etc.
 */
export default function IntervalsFields({ data, onChange }: IntervalsFieldsProps) {
  const displayWorkDuration = data.workDuration ? formatDuration(data.workDuration) : '';
  const displayRestDuration = data.restDuration ? formatDuration(data.restDuration) : '';

  const handleDurationChange = (field: 'workDuration' | 'restDuration', value: string) => {
    if (!value) {
      onChange({ [field]: null });
      return;
    }
    const parsed = parseDuration(value);
    if (parsed !== null) {
      onChange({ [field]: parsed });
    } else {
      const num = parseInt(value, 10);
      if (!isNaN(num)) {
        onChange({ [field]: num });
      }
    }
  };

  return (
    <div className={styles.fieldRow}>
      <label className={styles.fieldLabel}>
        Work Duration
        <input
          type="text"
          className={styles.fieldInput}
          value={displayWorkDuration}
          onChange={(e) => handleDurationChange('workDuration', e.target.value)}
          placeholder="e.g., 30s, 1m"
          title="Duration of work interval"
        />
      </label>
      <label className={styles.fieldLabel}>
        Rest Duration
        <input
          type="text"
          className={styles.fieldInput}
          value={displayRestDuration}
          onChange={(e) => handleDurationChange('restDuration', e.target.value)}
          placeholder="e.g., 10s, 30s"
          title="Duration of rest interval"
        />
      </label>
    </div>
  );
}
