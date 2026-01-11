import type { ExerciseData } from '../../../lib/exerciseFields';
import { parseDuration } from '../../../lib/exerciseFields';
import { formatDuration } from '../../../utils/durationUtils';
import styles from '../../../styles/ExerciseFields.module.css';

interface TimeFieldsProps {
  data: ExerciseData;
  onChange: (updates: Partial<ExerciseData>) => void;
}

/**
 * Time field group.
 * Fields: duration, rounds
 * Duration accepts formats like "1:30", "90s", "1m", "1h 30m"
 */
export default function TimeFields({ data, onChange }: TimeFieldsProps) {
  // Display duration in human-readable format
  const displayDuration = data.duration ? formatDuration(data.duration) : '';

  const handleDurationChange = (value: string) => {
    if (!value) {
      onChange({ duration: null });
      return;
    }
    // Try to parse as duration string
    const parsed = parseDuration(value);
    if (parsed !== null) {
      onChange({ duration: parsed });
    } else {
      // If not parseable, try as raw seconds
      const num = parseInt(value, 10);
      if (!isNaN(num)) {
        onChange({ duration: num });
      }
    }
  };

  return (
    <div className={styles.fieldRow}>
      <label className={styles.fieldLabel}>
        Duration
        <input
          type="text"
          className={styles.fieldInput}
          value={displayDuration}
          onChange={(e) => handleDurationChange(e.target.value)}
          placeholder="e.g., 1:30, 90s, 5m"
          title="Enter as MM:SS, Xs, Xm, or Xh"
        />
      </label>
      <label className={styles.fieldLabel}>
        Rounds
        <input
          type="number"
          className={styles.fieldInput}
          value={data.rounds ?? ''}
          onChange={(e) => onChange({ rounds: e.target.value ? parseInt(e.target.value, 10) : null })}
          placeholder="e.g., 3"
          min="1"
        />
      </label>
    </div>
  );
}
