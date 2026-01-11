import { useState, useCallback, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { Sparkles } from 'lucide-react';
import styles from '../styles/SetLogForm.module.css';
import { weightUnits, feelingRatings } from '../schema/WorkoutSchema';
import type { LogSetRequest, FeelingRating } from '../lib/sessionTracking';
import type { ExerciseResponse, ExerciseVariant } from '../lib/programBuilder';
import { ExerciseAutocomplete } from './ExerciseAutocomplete';
import { getExerciseTypeLabel } from '../utils/formatters';
import SetInputResistance from './SetInputResistance';
import { useSuggestWeight } from '../hooks/useSuggestWeight';

/** Minimum exercise name length */
const MIN_NAME_LENGTH = 3;

interface SetFormData {
  weight?: number;
  weightUnit: 'lbs' | 'kg';
  reps?: number;
  rir?: number;
  rpe?: number;
  isWarmup: boolean;
  isToFailure: boolean;
  isDropSet: boolean;
  notes?: string;
}

interface SetLogFormProps {
  exercise: ExerciseResponse | null;
  setNumber: number;
  orderInSession: number;
  onSubmit: (request: LogSetRequest) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
}

/**
 * Form for logging a single set during a workout.
 * Supports strength, cardio, and timed exercises.
 */
export default function SetLogForm({
  exercise,
  setNumber,
  orderInSession,
  onSubmit,
  onCancel,
  saving,
}: SetLogFormProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [exerciseName, setExerciseName] = useState(exercise?.name || '');
  const [exerciseType, setExerciseType] = useState(exercise?.exerciseType || 'resistance');
  const [selectedFeeling, setSelectedFeeling] = useState<FeelingRating | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Handle selecting an exercise variant from autocomplete
  const handleSelectVariant = useCallback((variant: ExerciseVariant) => {
    setExerciseName(variant.name);
    setExerciseType(variant.exerciseType || 'resistance');
    setNameError(null);
    // Could also auto-fill weight/reps from variant.weight, variant.reps, etc.
  }, []);

  // Validate exercise name
  const validateName = useCallback((name: string): boolean => {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      setNameError('Exercise name is required');
      return false;
    }
    if (trimmed.length < MIN_NAME_LENGTH) {
      setNameError(`Name must be at least ${MIN_NAME_LENGTH} characters`);
      return false;
    }
    setNameError(null);
    return true;
  }, []);

  // State for SetInputResistance (used for resistance exercises)
  const [inputWeight, setInputWeight] = useState(exercise?.weight || 135);
  const [inputReps, setInputReps] = useState(exercise?.resistanceFields?.reps || 8);
  const [inputWeightUnit, setInputWeightUnit] = useState<'lbs' | 'kg'>(
    (exercise?.weightUnit as 'lbs' | 'kg') || 'lbs'
  );

  // Smart weight suggestion
  const { suggestion, loading: suggestionLoading } = useSuggestWeight({
    exerciseName: exercise?.name || exerciseName,
    targetReps: inputReps,
    weightUnit: inputWeightUnit,
    enabled: exerciseType === 'resistance' && !!(exercise?.name || exerciseName),
  });

  // Apply suggestion when user clicks
  const handleApplySuggestion = useCallback(() => {
    if (suggestion?.suggestedWeight) {
      setInputWeight(suggestion.suggestedWeight);
    }
  }, [suggestion]);

  // Form for additional fields (RIR, RPE, toggles, notes)
  const {
    register,
    handleSubmit,
    watch,
  } = useForm<SetFormData>({
    defaultValues: {
      weight: exercise?.weight || undefined,
      weightUnit: (exercise?.weightUnit as 'lbs' | 'kg') || 'lbs',
      reps: exercise?.resistanceFields?.reps || undefined,
      rir: undefined,
      rpe: undefined,
      isWarmup: false,
      isToFailure: false,
      isDropSet: false,
      notes: undefined,
    },
  });

  // Focus trap for modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  // Handle form submission
  const handleFormSubmit = useCallback(async (data: SetFormData) => {
    // Validate exercise name for freestyle sessions
    if (!exercise && !validateName(exerciseName)) {
      return;
    }

    // For resistance exercises, use the SetInputResistance values
    const isResistance = exerciseType === 'resistance';
    const finalWeight = isResistance ? inputWeight : data.weight;
    const finalReps = isResistance ? inputReps : data.reps;
    const finalWeightUnit = isResistance ? inputWeightUnit : data.weightUnit;

    // Validate that resistance exercises have at least reps
    if (isResistance && (!finalReps || finalReps < 1)) {
      setFormError('At least 1 rep is required');
      return;
    }
    setFormError(null);

    const request: LogSetRequest = {
      exerciseId: exercise?.id,
      exerciseName: exerciseName.trim(),
      exerciseType,
      setNumber,
      orderInSession,
      weight: finalWeight,
      weightUnit: finalWeightUnit,
      reps: finalReps,
      rir: data.rir,
      rpe: data.rpe,
      isWarmup: data.isWarmup,
      isToFailure: data.isToFailure,
      isDropSet: data.isDropSet,
      feelingRating: selectedFeeling || undefined,
      notes: data.notes,
    };

    await onSubmit(request);
  }, [exercise, exerciseName, exerciseType, setNumber, orderInSession, selectedFeeling, onSubmit, validateName, inputWeight, inputReps, inputWeightUnit]);

  const isWarmup = watch('isWarmup');

  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div
        ref={modalRef}
        className={styles.modal}
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="set-form-title"
      >
        <header className={styles.header}>
          <h2 id="set-form-title" className={styles.title}>
            {exercise ? `Set ${setNumber}` : 'Log Set'}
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

        <form onSubmit={handleSubmit(handleFormSubmit)} className={styles.form}>
          {/* Exercise name (for freestyle) - uses autocomplete to prevent duplicates */}
          {!exercise && (
            <div className={styles.field}>
              <label className={styles.label}>
                Exercise Name
              </label>
              <ExerciseAutocomplete
                value={exerciseName}
                onChange={setExerciseName}
                onSelectVariant={handleSelectVariant}
                placeholder="Start typing to search..."
              />
              {nameError && (
                <span className={styles.fieldError}>{nameError}</span>
              )}
              <span className={styles.hint}>
                Select from your history or enter a new exercise
              </span>
            </div>
          )}

          {exercise && (
            <div className={styles.exerciseInfo}>
              <span className={styles.exerciseName}>{exercise.name}</span>
              <span className={styles.exerciseType}>{getExerciseTypeLabel(exercise.exerciseType)}</span>
            </div>
          )}

          {/* Weight and Reps - Use +/- buttons for resistance exercises */}
          {exerciseType === 'resistance' ? (
            <>
              {/* Smart weight suggestion */}
              {suggestion && !suggestionLoading && suggestion.suggestedWeight !== inputWeight && (
                <button
                  type="button"
                  className={styles.suggestionChip}
                  onClick={handleApplySuggestion}
                >
                  <Sparkles size={14} />
                  <span className={styles.suggestionWeight}>
                    {suggestion.suggestedWeight} {inputWeightUnit}
                  </span>
                  <span className={styles.suggestionReason}>{suggestion.reason}</span>
                </button>
              )}
              <SetInputResistance
                weight={inputWeight}
                weightUnit={inputWeightUnit}
                reps={inputReps}
                onWeightChange={setInputWeight}
                onRepsChange={setInputReps}
                onWeightUnitChange={setInputWeightUnit}
                disabled={saving}
              />
            </>
          ) : (
            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor="weight" className={styles.label}>
                  Weight
                </label>
                <div className={styles.inputGroup}>
                  <input
                    id="weight"
                    type="number"
                    step="0.5"
                    min="0"
                    {...register('weight', { valueAsNumber: true })}
                    className={`${styles.input} ${styles.inputNumber}`}
                    placeholder="0"
                  />
                  <select {...register('weightUnit')} className={styles.unitSelect}>
                    {weightUnits.map(unit => (
                      <option key={unit.value} value={unit.value}>
                        {unit.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="reps" className={styles.label}>
                  Reps <span className={styles.required}>*</span>
                </label>
                <input
                  id="reps"
                  type="number"
                  min="1"
                  {...register('reps', { valueAsNumber: true })}
                  className={`${styles.input} ${styles.inputNumber}`}
                  placeholder="1"
                  required
                />
              </div>
            </div>
          )}

          {/* RIR and RPE row */}
          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="rir" className={styles.label}>
                RIR <span className={styles.hint}>(Reps in Reserve)</span>
              </label>
              <input
                id="rir"
                type="number"
                min="0"
                max="10"
                {...register('rir', { valueAsNumber: true })}
                className={`${styles.input} ${styles.inputNumber}`}
                placeholder="0-10"
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="rpe" className={styles.label}>
                RPE <span className={styles.hint}>(Rate of Exertion)</span>
              </label>
              <input
                id="rpe"
                type="number"
                min="1"
                max="10"
                step="0.5"
                {...register('rpe', { valueAsNumber: true })}
                className={`${styles.input} ${styles.inputNumber}`}
                placeholder="1-10"
              />
            </div>
          </div>

          {/* Set type toggles */}
          <div className={styles.toggleGroup}>
            <label className={`${styles.toggle} ${isWarmup ? styles.toggleActive : ''}`}>
              <input
                type="checkbox"
                {...register('isWarmup')}
                className={styles.toggleInput}
              />
              <span className={styles.toggleLabel}>Warm-up</span>
            </label>

            <label className={styles.toggle}>
              <input
                type="checkbox"
                {...register('isToFailure')}
                className={styles.toggleInput}
              />
              <span className={styles.toggleLabel}>To Failure</span>
            </label>

            <label className={styles.toggle}>
              <input
                type="checkbox"
                {...register('isDropSet')}
                className={styles.toggleInput}
              />
              <span className={styles.toggleLabel}>Drop Set</span>
            </label>
          </div>

          {/* Feeling rating */}
          <div className={styles.field}>
            <label className={styles.label}>How did it feel?</label>
            <div className={styles.feelingButtons}>
              {feelingRatings.map(rating => (
                <button
                  key={rating.value}
                  type="button"
                  onClick={() => setSelectedFeeling(
                    selectedFeeling === rating.value ? null : rating.value as FeelingRating
                  )}
                  className={`${styles.feelingButton} ${
                    selectedFeeling === rating.value ? styles.feelingActive : ''
                  }`}
                  style={{
                    '--feeling-color': rating.color,
                  } as React.CSSProperties}
                >
                  {rating.label}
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
              placeholder="Any notes about this set..."
              rows={2}
            />
          </div>

          {/* Form error */}
          {formError && (
            <div className={styles.formError}>{formError}</div>
          )}

          {/* Actions */}
          <div className={styles.actions}>
            <button
              type="button"
              onClick={onCancel}
              className={styles.cancelButton}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.submitButton}
              disabled={saving || (!exercise && !exerciseName.trim())}
            >
              {saving ? 'Saving...' : 'Log Set'}
            </button>
          </div>
          <p className={styles.keyboardHint}>Press <kbd>Esc</kbd> to close</p>
        </form>
      </div>
    </div>
  );
}
