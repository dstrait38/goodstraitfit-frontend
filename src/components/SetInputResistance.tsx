import { Minus, Plus } from 'lucide-react';
import styles from '../styles/SetInputResistance.module.css';

interface SetInputResistanceProps {
  weight: number;
  weightUnit: 'lbs' | 'kg';
  reps: number;
  onWeightChange: (weight: number) => void;
  onRepsChange: (reps: number) => void;
  onWeightUnitChange?: (unit: 'lbs' | 'kg') => void;
  weightStep?: number;
  repsStep?: number;
  minWeight?: number;
  maxWeight?: number;
  minReps?: number;
  maxReps?: number;
  disabled?: boolean;
}

/**
 * Gym-optimized weight and reps input with large +/- buttons.
 * Designed for quick input during workouts - no typing required.
 */
export default function SetInputResistance({
  weight,
  weightUnit,
  reps,
  onWeightChange,
  onRepsChange,
  onWeightUnitChange,
  weightStep = 5,
  repsStep = 1,
  minWeight = 0,
  maxWeight = 2000,
  minReps = 1,
  maxReps = 100,
  disabled = false,
}: SetInputResistanceProps) {
  const handleWeightDecrease = () => {
    const newWeight = Math.max(minWeight, weight - weightStep);
    onWeightChange(newWeight);
  };

  const handleWeightIncrease = () => {
    const newWeight = Math.min(maxWeight, weight + weightStep);
    onWeightChange(newWeight);
  };

  const handleRepsDecrease = () => {
    const newReps = Math.max(minReps, reps - repsStep);
    onRepsChange(newReps);
  };

  const handleRepsIncrease = () => {
    const newReps = Math.min(maxReps, reps + repsStep);
    onRepsChange(newReps);
  };

  const toggleWeightUnit = () => {
    if (onWeightUnitChange) {
      onWeightUnitChange(weightUnit === 'lbs' ? 'kg' : 'lbs');
    }
  };

  return (
    <div className={styles.container}>
      {/* Weight Row */}
      <div className={styles.inputRow}>
        <button
          type="button"
          className={styles.stepButton}
          onClick={handleWeightDecrease}
          disabled={disabled || weight <= minWeight}
          aria-label={`Decrease weight by ${weightStep}`}
        >
          <Minus size={24} strokeWidth={3} />
          <span className={styles.stepLabel}>-{weightStep}</span>
        </button>

        <div className={styles.valueDisplay}>
          <span className={styles.value}>{weight}</span>
          <button
            type="button"
            className={styles.unitButton}
            onClick={toggleWeightUnit}
            disabled={disabled || !onWeightUnitChange}
            aria-label={`Switch to ${weightUnit === 'lbs' ? 'kg' : 'lbs'}`}
          >
            {weightUnit}
          </button>
        </div>

        <button
          type="button"
          className={styles.stepButton}
          onClick={handleWeightIncrease}
          disabled={disabled || weight >= maxWeight}
          aria-label={`Increase weight by ${weightStep}`}
        >
          <Plus size={24} strokeWidth={3} />
          <span className={styles.stepLabel}>+{weightStep}</span>
        </button>
      </div>

      {/* Reps Row */}
      <div className={styles.inputRow}>
        <button
          type="button"
          className={`${styles.stepButton} ${styles.stepButtonSmall}`}
          onClick={handleRepsDecrease}
          disabled={disabled || reps <= minReps}
          aria-label={`Decrease reps by ${repsStep}`}
        >
          <Minus size={20} strokeWidth={3} />
          <span className={styles.stepLabel}>-{repsStep}</span>
        </button>

        <div className={styles.valueDisplay}>
          <span className={styles.value}>{reps}</span>
          <span className={styles.unitLabel}>reps</span>
        </div>

        <button
          type="button"
          className={`${styles.stepButton} ${styles.stepButtonSmall}`}
          onClick={handleRepsIncrease}
          disabled={disabled || reps >= maxReps}
          aria-label={`Increase reps by ${repsStep}`}
        >
          <Plus size={20} strokeWidth={3} />
          <span className={styles.stepLabel}>+{repsStep}</span>
        </button>
      </div>
    </div>
  );
}
