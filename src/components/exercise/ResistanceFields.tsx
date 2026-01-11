import type { WeightUnit } from '../../lib/programBuilder';
import styles from '../../styles/ExerciseFields.module.css';

interface ResistanceFieldsProps {
  formData: Record<string, unknown>;
  setFormData: (data: Record<string, unknown>) => void;
  showAdvanced: boolean;
}

const weightUnits: WeightUnit[] = ['lbs', 'kg'];

export default function ResistanceFields({
  formData,
  setFormData,
  showAdvanced,
}: ResistanceFieldsProps) {
  const handleChange = (field: string, value: unknown) => {
    setFormData({ ...formData, [field]: value });
  };

  return (
    <div className={styles.fieldsContainer}>
      {/* Required Fields */}
      <div className={styles.fieldSection}>
        <h4 className={styles.sectionTitle}>Required</h4>
        <div className={styles.fieldRow}>
          <label className={styles.fieldLabel}>
            Sets
            <input
              type="number"
              className={styles.fieldInput}
              value={(formData.sets as number) || ''}
              onChange={(e) => handleChange('sets', parseInt(e.target.value) || null)}
              placeholder="e.g., 3"
              min="1"
              required
            />
          </label>
          <label className={styles.fieldLabel}>
            Reps
            <input
              type="number"
              className={styles.fieldInput}
              value={(formData.reps as number) || ''}
              onChange={(e) => handleChange('reps', parseInt(e.target.value) || null)}
              placeholder="e.g., 10"
              min="1"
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
              placeholder="e.g., 185"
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
            Rest Between Sets (sec)
            <input
              type="number"
              className={styles.fieldInput}
              value={(formData.restBetweenSets as number) || ''}
              onChange={(e) => handleChange('restBetweenSets', parseInt(e.target.value) || null)}
              placeholder="e.g., 90"
              min="0"
            />
          </label>
          <label className={styles.fieldLabel}>
            Equipment
            <input
              type="text"
              className={styles.fieldInput}
              value={(formData.equipment as string) || ''}
              onChange={(e) => handleChange('equipment', e.target.value || null)}
              placeholder="e.g., Barbell"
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
              Max Reps (for rep ranges)
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.repsMax as number) || ''}
                onChange={(e) => handleChange('repsMax', parseInt(e.target.value) || null)}
                placeholder="e.g., 12"
                min="1"
              />
            </label>
            <label className={styles.fieldLabel}>
              RPE (1-10)
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.rpe as number) || ''}
                onChange={(e) => handleChange('rpe', parseInt(e.target.value) || null)}
                placeholder="e.g., 8"
                min="1"
                max="10"
              />
            </label>
          </div>
          <div className={styles.fieldRow}>
            <label className={styles.fieldLabel}>
              Percent of Max (%)
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.percentOfMax as number) || ''}
                onChange={(e) => handleChange('percentOfMax', parseInt(e.target.value) || null)}
                placeholder="e.g., 75"
                min="1"
                max="100"
              />
            </label>
          </div>

          {/* Tempo Fields */}
          <div className={styles.tempoSection}>
            <h5 className={styles.tempoTitle}>Tempo (seconds per phase)</h5>
            <div className={styles.fieldRow}>
              <label className={styles.fieldLabel}>
                Down
                <input
                  type="number"
                  className={styles.fieldInput}
                  value={(formData.tempoDown as number) || ''}
                  onChange={(e) => handleChange('tempoDown', parseInt(e.target.value) || null)}
                  placeholder="2"
                  min="0"
                />
              </label>
              <label className={styles.fieldLabel}>
                Pause
                <input
                  type="number"
                  className={styles.fieldInput}
                  value={(formData.tempoPause as number) || ''}
                  onChange={(e) => handleChange('tempoPause', parseInt(e.target.value) || null)}
                  placeholder="0"
                  min="0"
                />
              </label>
              <label className={styles.fieldLabel}>
                Up
                <input
                  type="number"
                  className={styles.fieldInput}
                  value={(formData.tempoUp as number) || ''}
                  onChange={(e) => handleChange('tempoUp', parseInt(e.target.value) || null)}
                  placeholder="1"
                  min="0"
                />
              </label>
              <label className={styles.fieldLabel}>
                Hold
                <input
                  type="number"
                  className={styles.fieldInput}
                  value={(formData.tempoHold as number) || ''}
                  onChange={(e) => handleChange('tempoHold', parseInt(e.target.value) || null)}
                  placeholder="0"
                  min="0"
                />
              </label>
            </div>
          </div>

          {/* Checkboxes */}
          <div className={styles.checkboxGroup}>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={(formData.isDropSet as boolean) || false}
                onChange={(e) => handleChange('isDropSet', e.target.checked)}
              />
              <span>Drop Set</span>
            </label>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={(formData.isWarmup as boolean) || false}
                onChange={(e) => handleChange('isWarmup', e.target.checked)}
              />
              <span>Warm-up Set</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
