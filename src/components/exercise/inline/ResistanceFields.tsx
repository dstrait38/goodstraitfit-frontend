import { useState, useEffect } from 'react';
import styles from '../../../styles/SessionEditorModal.module.css';
import UnitDropdown from './UnitDropdown';

interface ResistanceFieldsProps {
  data: {
    sets?: number | null;
    reps?: number | null;
    repsMax?: number | null;
    weight?: number | null;
    weightUnit?: string | null;
  };
  onChange: (field: string, value: unknown) => void;
}

/**
 * Format reps and repsMax into display string
 * Examples: "10", "8-12", ""
 */
function formatRepRange(reps: number | null | undefined, repsMax: number | null | undefined): string {
  if (reps && repsMax && repsMax > reps) {
    return `${reps}-${repsMax}`;
  }
  if (reps) {
    return String(reps);
  }
  return '';
}

/**
 * Parse rep range string into reps and repsMax
 * Accepts: "10", "8-12", "8 - 12", "8 to 12"
 */
function parseRepRange(value: string): { reps: number | null; repsMax: number | null } {
  const trimmed = value.trim();
  if (!trimmed) {
    return { reps: null, repsMax: null };
  }

  // Check for range format (8-12, 8 - 12, 8 to 12)
  const rangeMatch = trimmed.match(/^(\d+)\s*[-–—]\s*(\d+)$/) ||
                     trimmed.match(/^(\d+)\s+to\s+(\d+)$/i);
  if (rangeMatch) {
    const min = parseInt(rangeMatch[1], 10);
    const max = parseInt(rangeMatch[2], 10);
    if (max > min) {
      return { reps: min, repsMax: max };
    }
    // If max <= min, treat as single value
    return { reps: min, repsMax: null };
  }

  // Single number
  const num = parseInt(trimmed, 10);
  if (!isNaN(num) && num > 0) {
    return { reps: num, repsMax: null };
  }

  return { reps: null, repsMax: null };
}

export default function ResistanceFields({ data, onChange }: ResistanceFieldsProps) {
  // Local state for the rep range input to allow freeform typing
  const [repRangeValue, setRepRangeValue] = useState(() =>
    formatRepRange(data.reps, data.repsMax)
  );

  // Sync local state when external data changes
  useEffect(() => {
    const formatted = formatRepRange(data.reps, data.repsMax);
    setRepRangeValue(formatted);
  }, [data.reps, data.repsMax]);

  const handleRepRangeChange = (value: string) => {
    setRepRangeValue(value);
  };

  const handleRepRangeBlur = () => {
    const { reps, repsMax } = parseRepRange(repRangeValue);
    onChange('reps', reps);
    onChange('repsMax', repsMax);
    // Reformat the display value
    setRepRangeValue(formatRepRange(reps, repsMax));
  };

  return (
    <>
      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Sets</label>
        <input
          type="number"
          className={styles.fieldInput}
          value={data.sets ?? ''}
          onChange={(e) => onChange('sets', e.target.value ? parseInt(e.target.value) : null)}
          placeholder="3"
          min={1}
        />
      </div>

      <span className={styles.separator}>&times;</span>

      <div className={styles.fieldGroup}>
        <label className={styles.fieldLabel}>Reps</label>
        <input
          type="text"
          className={styles.fieldInput}
          value={repRangeValue}
          onChange={(e) => handleRepRangeChange(e.target.value)}
          onBlur={handleRepRangeBlur}
          placeholder="8-12"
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
          placeholder="135"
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
