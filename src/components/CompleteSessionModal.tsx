import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import styles from '../styles/CompleteSessionModal.module.css';
import { completeSessionSchema, type CompleteSessionFormData } from '../schema/WorkoutSchema';
import type { SessionLogResponse, CompleteSessionLogRequest } from '../lib/sessionTracking';
import { formatDuration } from '../lib/sessionTracking';

interface CompleteSessionModalProps {
  sessionLog: SessionLogResponse;
  onComplete: (request: CompleteSessionLogRequest) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
}

const ratingLabels = [
  { value: 1, label: 'Terrible' },
  { value: 2, label: 'Very Bad' },
  { value: 3, label: 'Bad' },
  { value: 4, label: 'Below Average' },
  { value: 5, label: 'Average' },
  { value: 6, label: 'Above Average' },
  { value: 7, label: 'Good' },
  { value: 8, label: 'Great' },
  { value: 9, label: 'Excellent' },
  { value: 10, label: 'Perfect' },
];

/**
 * Modal for completing a session with rating, notes, and conditions.
 */
export default function CompleteSessionModal({
  sessionLog,
  onComplete,
  onCancel,
  saving,
}: CompleteSessionModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [selectedRating, setSelectedRating] = useState<number | null>(null);

  const {
    register,
    handleSubmit,
  } = useForm<CompleteSessionFormData>({
    resolver: zodResolver(completeSessionSchema),
    defaultValues: {
      overallRating: undefined,
      notes: '',
      sleepHours: undefined,
      stressLevel: undefined,
      energyLevel: undefined,
      fasted: false,
    },
  });

  // Calculate session duration
  const durationSeconds = sessionLog.startedAt
    ? Math.floor((Date.now() - new Date(sessionLog.startedAt).getTime()) / 1000)
    : 0;

  // Escape key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  const handleFormSubmit = async (data: CompleteSessionFormData) => {
    const request: CompleteSessionLogRequest = {
      overallRating: selectedRating || data.overallRating,
      notes: data.notes,
      conditions: {
        sleepHours: data.sleepHours,
        stressLevel: data.stressLevel,
        energyLevel: data.energyLevel,
        fasted: data.fasted,
      },
    };
    await onComplete(request);
  };

  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div
        ref={modalRef}
        className={styles.modal}
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="complete-modal-title"
      >
        <header className={styles.header}>
          <h2 id="complete-modal-title" className={styles.title}>
            Complete Session
          </h2>
          <button
            onClick={onCancel}
            className={styles.closeButton}
            aria-label="Close"
            disabled={saving}
          >
            ×
          </button>
        </header>

        {/* Session summary */}
        <div className={styles.summary}>
          <div className={styles.summaryItem}>
            <span className={styles.summaryValue}>{formatDuration(durationSeconds)}</span>
            <span className={styles.summaryLabel}>Duration</span>
          </div>
          <div className={styles.summaryItem}>
            <span className={styles.summaryValue}>{sessionLog.totalSets}</span>
            <span className={styles.summaryLabel}>Sets</span>
          </div>
          <div className={styles.summaryItem}>
            <span className={styles.summaryValue}>{sessionLog.exercisesCompleted}</span>
            <span className={styles.summaryLabel}>Exercises</span>
          </div>
          <div className={styles.summaryItem}>
            <span className={styles.summaryValue}>
              {sessionLog.totalVolume > 1000
                ? `${(sessionLog.totalVolume / 1000).toFixed(1)}k`
                : sessionLog.totalVolume}
            </span>
            <span className={styles.summaryLabel}>Volume</span>
          </div>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className={styles.form}>
          {/* Overall rating */}
          <div className={styles.field}>
            <label className={styles.label}>
              How was your session?
              {selectedRating && (
                <span className={styles.ratingLabel}>
                  {ratingLabels.find(r => r.value === selectedRating)?.label}
                </span>
              )}
            </label>
            <div className={styles.ratingButtons}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(rating => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => setSelectedRating(rating)}
                  className={`${styles.ratingButton} ${
                    selectedRating === rating ? styles.ratingActive : ''
                  } ${rating <= 3 ? styles.ratingLow : rating >= 8 ? styles.ratingHigh : ''}`}
                >
                  {rating}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className={styles.field}>
            <label htmlFor="notes" className={styles.label}>
              Notes <span className={styles.optional}>(optional)</span>
            </label>
            <textarea
              id="notes"
              {...register('notes')}
              className={styles.textarea}
              placeholder="How did the session feel? Any observations..."
              rows={3}
            />
          </div>

          {/* Conditions section - now prominent */}
          <div className={styles.conditionsSection}>
            <div className={styles.conditionsHeader}>
              <span className={styles.conditionsTitle}>How were you feeling?</span>
              <span className={styles.conditionsSubtitle}>Track factors that affect performance</span>
            </div>
            <div className={styles.conditionsGrid}>
              <div className={styles.conditionField}>
                <div className={styles.conditionIcon}>🌙</div>
                <label htmlFor="sleepHours" className={styles.labelSmall}>
                  Sleep
                </label>
                <div className={styles.conditionInputWrapper}>
                  <input
                    id="sleepHours"
                    type="number"
                    step="0.5"
                    min="0"
                    max="24"
                    {...register('sleepHours', { valueAsNumber: true })}
                    className={styles.inputSmall}
                    placeholder="7"
                  />
                  <span className={styles.inputUnit}>hrs</span>
                </div>
              </div>

              <div className={styles.conditionField}>
                <div className={styles.conditionIcon}>⚡</div>
                <label htmlFor="energyLevel" className={styles.labelSmall}>
                  Energy
                </label>
                <div className={styles.conditionInputWrapper}>
                  <input
                    id="energyLevel"
                    type="number"
                    min="1"
                    max="10"
                    {...register('energyLevel', { valueAsNumber: true })}
                    className={styles.inputSmall}
                    placeholder="7"
                  />
                  <span className={styles.inputUnit}>/10</span>
                </div>
              </div>

              <div className={styles.conditionField}>
                <div className={styles.conditionIcon}>😤</div>
                <label htmlFor="stressLevel" className={styles.labelSmall}>
                  Stress
                </label>
                <div className={styles.conditionInputWrapper}>
                  <input
                    id="stressLevel"
                    type="number"
                    min="1"
                    max="10"
                    {...register('stressLevel', { valueAsNumber: true })}
                    className={styles.inputSmall}
                    placeholder="5"
                  />
                  <span className={styles.inputUnit}>/10</span>
                </div>
              </div>

              <div className={styles.conditionField}>
                <div className={styles.conditionIcon}>🍽️</div>
                <label className={`${styles.checkboxLabel} ${styles.labelSmall}`}>
                  <input
                    type="checkbox"
                    {...register('fasted')}
                    className={styles.checkbox}
                  />
                  Fasted
                </label>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className={styles.actions}>
            <button
              type="button"
              onClick={onCancel}
              className={styles.cancelButton}
              disabled={saving}
            >
              Keep Going
            </button>
            <button
              type="submit"
              className={styles.submitButton}
              disabled={saving}
            >
              {saving ? 'Completing...' : 'Complete Session'}
            </button>
          </div>
          <p className={styles.keyboardHint}>Press <kbd>Esc</kbd> to keep going</p>
        </form>
      </div>
    </div>
  );
}
