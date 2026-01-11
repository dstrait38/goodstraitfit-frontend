import { useState, useEffect } from 'react';
import type { WeightUnit, Intensity } from '../../lib/programBuilder';
import styles from '../../styles/ExerciseFields.module.css';

interface TimedFieldsProps {
  formData: Record<string, unknown>;
  setFormData: (data: Record<string, unknown>) => void;
  showAdvanced: boolean;
}

const weightUnits: WeightUnit[] = ['lbs', 'kg'];
const intensityOptions: Intensity[] = ['low', 'moderate', 'high', 'max_effort'];

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function parseDuration(value: string): number {
  const parts = value.split(':');
  if (parts.length === 2) {
    const mins = parseInt(parts[0]) || 0;
    const secs = parseInt(parts[1]) || 0;
    return mins * 60 + secs;
  }
  return parseInt(value) || 0;
}

export default function TimedFields({
  formData,
  setFormData,
  showAdvanced,
}: TimedFieldsProps) {
  const [durationInput, setDurationInput] = useState('00:00');

  useEffect(() => {
    const duration = formData.duration as number;
    if (duration) {
      setDurationInput(formatDuration(duration));
    }
  }, [formData.duration]);

  const handleChange = (field: string, value: unknown) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleDurationChange = (value: string) => {
    setDurationInput(value);
    const seconds = parseDuration(value);
    handleChange('duration', seconds > 0 ? seconds : null);
  };

  return (
    <div className={styles.fieldsContainer}>
      {/* Required Fields */}
      <div className={styles.fieldSection}>
        <h4 className={styles.sectionTitle}>Required</h4>
        <div className={styles.fieldRow}>
          <label className={styles.fieldLabel}>
            Duration (MM:SS)
            <input
              type="text"
              className={styles.fieldInput}
              value={durationInput}
              onChange={(e) => handleDurationChange(e.target.value)}
              placeholder="00:00"
              pattern="[0-9]{1,2}:[0-9]{2}"
              required
            />
          </label>
        </div>
      </div>

      {/* Basic Optional Fields */}
      <div className={styles.fieldSection}>
        <h4 className={styles.sectionTitle}>Optional</h4>
        <div className={styles.fieldRow}>
          <label className={styles.fieldLabel}>
            Weight
            <input
              type="number"
              className={styles.fieldInput}
              value={(formData.weight as number) || ''}
              onChange={(e) => handleChange('weight', parseFloat(e.target.value) || null)}
              placeholder="e.g., 45"
              step="0.5"
              min="0"
            />
          </label>
          <label className={styles.fieldLabel}>
            Unit
            <select
              className={styles.fieldSelect}
              value={(formData.weightUnit as string) || 'lbs'}
              onChange={(e) => handleChange('weightUnit', e.target.value)}
            >
              {weightUnits.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className={styles.fieldRow}>
          <label className={styles.fieldLabel}>
            Equipment
            <input
              type="text"
              className={styles.fieldInput}
              value={(formData.equipment as string) || ''}
              onChange={(e) => handleChange('equipment', e.target.value || null)}
              placeholder="e.g., Kettlebell"
            />
          </label>
        </div>
        <div className={styles.fieldRow}>
          <label className={`${styles.fieldLabel} ${styles.fullWidth}`}>
            Notes
            <textarea
              className={styles.fieldTextarea}
              value={(formData.notes as string) || ''}
              onChange={(e) => handleChange('notes', e.target.value || null)}
              placeholder="Any additional notes..."
              rows={2}
            />
          </label>
        </div>
      </div>

      {/* Advanced Fields */}
      {showAdvanced && (
        <div className={styles.fieldSection}>
          <h4 className={styles.sectionTitle}>Advanced</h4>
          <div className={styles.fieldRow}>
            <label className={styles.fieldLabel}>
              Target Reps
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.targetReps as number) || ''}
                onChange={(e) => handleChange('targetReps', parseInt(e.target.value) || null)}
                placeholder="e.g., 12"
                min="0"
              />
            </label>
            <label className={styles.fieldLabel}>
              Rounds
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.rounds as number) || ''}
                onChange={(e) => handleChange('rounds', parseInt(e.target.value) || null)}
                placeholder="e.g., 3"
                min="0"
              />
            </label>
          </div>
          <div className={styles.fieldRow}>
            <label className={styles.fieldLabel}>
              Rest Between Rounds (sec)
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.restBetweenRounds as number) || ''}
                onChange={(e) => handleChange('restBetweenRounds', parseInt(e.target.value) || null)}
                placeholder="e.g., 90"
                min="0"
              />
            </label>
            <label className={styles.fieldLabel}>
              Intensity
              <select
                className={styles.fieldSelect}
                value={(formData.intensity as string) || ''}
                onChange={(e) => handleChange('intensity', e.target.value || null)}
              >
                <option value="">Select intensity</option>
                {intensityOptions.map((intensity) => (
                  <option key={intensity} value={intensity}>
                    {intensity.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
