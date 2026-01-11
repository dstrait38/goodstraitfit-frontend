import type { ExerciseType, ExerciseResponse } from '../lib/programBuilder';
import type { ExerciseData } from '../lib/exerciseFields';
import { formatDuration } from './durationUtils';

/**
 * Exercise type display labels
 */
const EXERCISE_TYPE_LABELS: Record<ExerciseType, string> = {
  resistance: 'Strength',
  cardio: 'Cardio',
  timed: 'Timed',
  stretch: 'Stretch',
};

/**
 * Get display label for an exercise type
 */
export function getExerciseTypeLabel(type: ExerciseType | string): string {
  return EXERCISE_TYPE_LABELS[type as ExerciseType] ?? type;
}

/**
 * Get full display info for an exercise type (label only)
 */
export function getExerciseTypeInfo(type: ExerciseType | string): { label: string } {
  return { label: EXERCISE_TYPE_LABELS[type as ExerciseType] ?? type };
}

/**
 * Format a date string for short display (e.g., "Dec 25, 2025")
 */
export function formatShortDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Extract exercise data from response (handles legacy and new format)
 */
function extractData(exercise: ExerciseResponse): ExerciseData {
  if (exercise.data) return exercise.data;

  const data: ExerciseData = {};
  if (exercise.weight !== undefined) data.weight = exercise.weight;
  if (exercise.weightUnit) data.weightUnit = exercise.weightUnit as ExerciseData['weightUnit'];

  if (exercise.resistanceFields) {
    Object.assign(data, {
      sets: exercise.resistanceFields.sets,
      reps: exercise.resistanceFields.reps,
      repsMax: exercise.resistanceFields.repsMax,
    });
  }
  if (exercise.cardioFields) {
    Object.assign(data, {
      distance: exercise.cardioFields.distance,
      distanceUnit: exercise.cardioFields.distanceUnit,
      pace: exercise.cardioFields.targetPace,
      duration: exercise.cardioFields.targetDuration,
    });
  }
  if (exercise.timedFields) {
    Object.assign(data, {
      rounds: exercise.timedFields.rounds,
      duration: exercise.timedFields.duration,
    });
  }
  return data;
}

/**
 * Format exercise display for the simplified inline system.
 * Returns a concise summary like "3 x 10 @ 135 lbs" or "5 mi @ 8:30/mi"
 */
export function formatExerciseDisplaySimple(exercise: ExerciseResponse): string {
  const data = extractData(exercise);
  const type = exercise.exerciseType;

  switch (type) {
    case 'resistance': {
      const reps = data.repsMax ? `${data.reps}-${data.repsMax}` : data.reps;
      // Show "BW" (bodyweight) when no weight is specified
      const weight = data.weight ? ` @ ${data.weight} ${data.weightUnit || 'lbs'}` : ' (BW)';
      if (data.sets && reps) {
        return `${data.sets} x ${reps}${weight}`;
      }
      if (data.sets) return `${data.sets} sets${weight}`;
      if (reps) return `${reps} reps${weight}`;
      return data.weight ? `${data.weight} ${data.weightUnit || 'lbs'}` : 'Bodyweight';
    }

    case 'cardio': {
      const parts: string[] = [];
      if (data.distance) {
        parts.push(`${data.distance} ${data.distanceUnit || 'mi'}`);
      }
      if (data.duration) {
        parts.push(formatDuration(data.duration));
      }
      const pace = data.pace || data.targetPace;
      if (pace) {
        parts.push(`@ ${pace}/${data.distanceUnit || 'mi'}`);
      }
      return parts.join(' ') || 'Cardio';
    }

    case 'timed': {
      const dur = formatDuration(data.duration);
      const rounds = data.rounds ? `${data.rounds} x ` : '';
      const weight = data.weight ? ` @ ${data.weight} ${data.weightUnit || 'lbs'}` : '';
      return `${rounds}${dur}${weight}`.trim() || 'Timed';
    }

    case 'stretch': {
      const holdDur = formatDuration(data.duration);
      const perSide = data.perSide ? ' each side' : '';
      return `${holdDur}${perSide}`.trim() || 'Stretch';
    }

    default:
      return type || 'Exercise';
  }
}
