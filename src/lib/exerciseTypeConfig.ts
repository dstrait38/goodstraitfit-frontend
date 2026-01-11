/**
 * Shared exercise type configuration.
 * Single source of truth for exercise type labels, colors, icons, and hints.
 * Used by SessionEditorModal, ExerciseTypeDropdown, and related components.
 */
import { Dumbbell, Activity, Timer, Leaf } from 'lucide-react';
import type { ExerciseType } from './programBuilder';

export interface ExerciseTypeConfig {
  label: string;
  icon: typeof Dumbbell;
  color: string;
  backgroundColor: string;
  moreHint: string;
}

export const EXERCISE_TYPE_CONFIG: Record<ExerciseType, ExerciseTypeConfig> = {
  resistance: {
    label: 'Resistance',
    icon: Dumbbell,
    color: '#92400e',
    backgroundColor: '#fef3c7',
    moreHint: 'tempo, rest, RPE, equipment',
  },
  cardio: {
    label: 'Cardio',
    icon: Activity,
    color: '#065f46',
    backgroundColor: '#d1fae5',
    moreHint: 'HR zone, watts, calories',
  },
  timed: {
    label: 'Timed',
    icon: Timer,
    color: '#1e40af',
    backgroundColor: '#dbeafe',
    moreHint: 'rest between rounds, target reps',
  },
  stretch: {
    label: 'Stretch',
    icon: Leaf,
    color: '#166534',
    backgroundColor: '#dcfce7',
    moreHint: 'hold type, equipment, notes',
  },
};

export const EXERCISE_TYPES: readonly ExerciseType[] = [
  'resistance',
  'cardio',
  'timed',
  'stretch',
] as const;

/**
 * Get CSS class suffix for exercise type (e.g., "Resistance" for resistance)
 */
export function getTypeClassSuffix(type: ExerciseType): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}
