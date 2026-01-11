import type { DistanceUnit, Terrain } from '../../lib/programBuilder';
import styles from '../../styles/ExerciseFields.module.css';

interface CardioFieldsProps {
  formData: Record<string, unknown>;
  setFormData: (data: Record<string, unknown>) => void;
  showAdvanced: boolean;
}

const distanceUnits: DistanceUnit[] = ['miles', 'kilometers', 'meters', 'yards'];
const terrainOptions: Terrain[] = ['flat', 'hilly', 'trail', 'track', 'treadmill', 'indoor'];

export default function CardioFields({
  formData,
  setFormData,
  showAdvanced,
}: CardioFieldsProps) {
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
            Distance
            <input
              type="number"
              className={styles.fieldInput}
              value={(formData.distance as number) || ''}
              onChange={(e) => handleChange('distance', parseFloat(e.target.value) || null)}
              placeholder="e.g., 5"
              step="0.1"
              min="0"
              required
            />
          </label>
          <label className={styles.fieldLabel}>
            Unit
            <select
              className={styles.fieldSelect}
              value={(formData.distanceUnit as string) || 'miles'}
              onChange={(e) => handleChange('distanceUnit', e.target.value)}
              required
            >
              {distanceUnits.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Basic Optional Fields */}
      <div className={styles.fieldSection}>
        <h4 className={styles.sectionTitle}>Optional</h4>
        <div className={styles.fieldRow}>
          <label className={styles.fieldLabel}>
            Target Pace
            <input
              type="text"
              className={styles.fieldInput}
              value={(formData.targetPace as string) || ''}
              onChange={(e) => handleChange('targetPace', e.target.value || null)}
              placeholder="e.g., 8:30/mile"
            />
          </label>
          <label className={styles.fieldLabel}>
            Equipment
            <input
              type="text"
              className={styles.fieldInput}
              value={(formData.equipment as string) || ''}
              onChange={(e) => handleChange('equipment', e.target.value || null)}
              placeholder="e.g., Treadmill"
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
              Target Duration (seconds)
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.targetDuration as number) || ''}
                onChange={(e) => handleChange('targetDuration', parseInt(e.target.value) || null)}
                placeholder="e.g., 1800"
                min="0"
              />
            </label>
            <label className={styles.fieldLabel}>
              Heart Rate Zone (1-5)
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.targetHeartRateZone as number) || ''}
                onChange={(e) => handleChange('targetHeartRateZone', parseInt(e.target.value) || null)}
                placeholder="e.g., 3"
                min="1"
                max="5"
              />
            </label>
          </div>
          <div className={styles.fieldRow}>
            <label className={styles.fieldLabel}>
              Incline (%)
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.incline as number) || ''}
                onChange={(e) => handleChange('incline', parseFloat(e.target.value) || null)}
                placeholder="e.g., 2.5"
                step="0.5"
                min="0"
              />
            </label>
            <label className={styles.fieldLabel}>
              Resistance
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.resistance as number) || ''}
                onChange={(e) => handleChange('resistance', parseInt(e.target.value) || null)}
                placeholder="e.g., 8"
                min="0"
              />
            </label>
          </div>
          <div className={styles.fieldRow}>
            <label className={styles.fieldLabel}>
              Stroke Rate (for rowing)
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.strokeRate as number) || ''}
                onChange={(e) => handleChange('strokeRate', parseInt(e.target.value) || null)}
                placeholder="e.g., 24"
                min="0"
              />
            </label>
            <label className={styles.fieldLabel}>
              Terrain
              <select
                className={styles.fieldSelect}
                value={(formData.terrain as string) || ''}
                onChange={(e) => handleChange('terrain', e.target.value || null)}
              >
                <option value="">Select terrain</option>
                {terrainOptions.map((terrain) => (
                  <option key={terrain} value={terrain}>
                    {terrain}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className={styles.fieldRow}>
            <label className={styles.fieldLabel}>
              Intervals
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.intervals as number) || ''}
                onChange={(e) => handleChange('intervals', parseInt(e.target.value) || null)}
                placeholder="e.g., 6"
                min="0"
              />
            </label>
            <label className={styles.fieldLabel}>
              Rest Between Intervals (sec)
              <input
                type="number"
                className={styles.fieldInput}
                value={(formData.restBetweenIntervals as number) || ''}
                onChange={(e) => handleChange('restBetweenIntervals', parseInt(e.target.value) || null)}
                placeholder="e.g., 60"
                min="0"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
