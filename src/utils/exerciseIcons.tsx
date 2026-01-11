import { Dumbbell, Activity, Timer, Maximize2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/**
 * Icon mapping for exercise types.
 * Single source of truth - import this instead of duplicating.
 */
export const EXERCISE_TYPE_ICONS: Record<string, LucideIcon> = {
  resistance: Dumbbell,
  cardio: Activity,
  timed: Timer,
  stretch: Maximize2,
};

/**
 * Get the icon component for an exercise type.
 */
export function getExerciseTypeIcon(type: string): LucideIcon | null {
  return EXERCISE_TYPE_ICONS[type] || null;
}
