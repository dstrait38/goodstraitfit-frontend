import { formatDurationHuman } from '../utils/durationUtils';

/**
 * Field categories for the flexible exercise system.
 * Each category groups related fields that can be toggled on/off per exercise.
 */

export type FieldCategory =
  | 'setsReps'
  | 'load'
  | 'distance'
  | 'time'
  | 'intervals'
  | 'intensity'
  | 'tempo'
  | 'modifiers'
  | 'stretch';

export type ExerciseTemplate = 'resistance' | 'cardio' | 'timed' | 'stretch';

/**
 * Unified exercise data containing all possible fields.
 * The exerciseType (template) and enabledCategories determine which fields
 * are shown in the UI, but all fields can be stored for any exercise.
 */
export interface ExerciseData {
  // Sets & Reps
  sets?: number | null;
  reps?: number | null;
  repsMax?: number | null;

  // Load
  weight?: number | null;
  weightUnit?: 'lbs' | 'kg' | 'bodyweight' | 'band' | null;

  // Distance
  distance?: number | null;
  distanceUnit?: 'miles' | 'km' | 'meters' | 'yards' | 'mi' | null;
  targetPace?: string | null;
  pace?: string | null; // New simplified field (alias for targetPace)
  elevation?: number | null;

  // Time
  duration?: number | null;
  rounds?: number | null;

  // Intervals
  workDuration?: number | null;
  restDuration?: number | null;

  // Intensity
  rpe?: number | null;
  hrZone?: number | null;
  watts?: number | null;
  calories?: number | null;
  percentOfMax?: number | null;

  // Tempo
  tempoDown?: number | null;
  tempoPause?: number | null;
  tempoUp?: number | null;
  tempoHold?: number | null;

  // Modifiers
  unilateral?: boolean | null;
  restBetweenSets?: number | null;
  isDropSet?: boolean | null;
  isSupersetWith?: number | null;
  isWarmup?: boolean | null;

  // Legacy cardio fields
  targetDuration?: number | null;
  targetHeartRateZone?: number | null;
  incline?: number | null;
  resistance?: number | null;
  strokeRate?: number | null;
  intervals?: number | null;
  restBetweenIntervals?: number | null;
  terrain?: string | null;

  // Legacy timed fields
  targetReps?: number | null;
  restBetweenRounds?: number | null;
  intensity?: string | null;

  // Stretch fields
  perSide?: boolean | null;
  holdType?: 'static' | 'dynamic' | 'pnf' | null;

  // Shared fields (stored on exercise, not in data object in API)
  notes?: string | null;
  equipment?: string | null;

  // UI state persistence
  enabledCategories?: FieldCategory[];
}

/**
 * Default enabled categories for each exercise template
 */
export const TEMPLATE_DEFAULTS: Record<ExerciseTemplate, FieldCategory[]> = {
  resistance: ['setsReps', 'load'],
  cardio: ['distance', 'time'],
  timed: ['time', 'setsReps'],
  stretch: ['time', 'stretch'],
};

/**
 * Field category definitions with labels, descriptions, and contained fields
 */
export const FIELD_CATEGORIES: Record<
  FieldCategory,
  {
    label: string;
    description: string;
    fields: string[];
  }
> = {
  setsReps: {
    label: 'Sets & Reps',
    description: 'Track sets and repetitions',
    fields: ['sets', 'reps', 'repsMax'],
  },
  load: {
    label: 'Load',
    description: 'Weight or resistance level',
    fields: ['weight', 'weightUnit'],
  },
  distance: {
    label: 'Distance',
    description: 'Distance and pace tracking',
    fields: ['distance', 'distanceUnit', 'targetPace'],
  },
  time: {
    label: 'Time',
    description: 'Duration and rounds',
    fields: ['duration', 'rounds'],
  },
  intervals: {
    label: 'Intervals',
    description: 'Work/rest intervals',
    fields: ['workDuration', 'restDuration'],
  },
  intensity: {
    label: 'Intensity',
    description: 'RPE, heart rate, power',
    fields: ['rpe', 'hrZone', 'watts', 'calories', 'percentOfMax'],
  },
  tempo: {
    label: 'Tempo',
    description: 'Movement timing',
    fields: ['tempoDown', 'tempoPause', 'tempoUp', 'tempoHold'],
  },
  modifiers: {
    label: 'Modifiers',
    description: 'Special exercise flags',
    fields: ['unilateral', 'restBetweenSets', 'isDropSet', 'isSupersetWith', 'isWarmup'],
  },
  stretch: {
    label: 'Stretch',
    description: 'Hold duration and side',
    fields: ['perSide', 'holdType'],
  },
};

/**
 * All available field categories in display order
 */
export const ALL_CATEGORIES: FieldCategory[] = [
  'setsReps',
  'load',
  'distance',
  'time',
  'intervals',
  'intensity',
  'tempo',
  'modifiers',
  'stretch',
];

/**
 * Get default enabled categories for a template, with fallback
 */
export function getDefaultCategories(template: ExerciseTemplate | string): FieldCategory[] {
  return TEMPLATE_DEFAULTS[template as ExerciseTemplate] || TEMPLATE_DEFAULTS.resistance;
}

/**
 * Format exercise display string based on populated fields.
 * Intelligently combines fields for a concise summary.
 */
export function formatExerciseDisplay(data: ExerciseData, template: ExerciseTemplate): string {
  const parts: string[] = [];

  switch (template) {
    case 'resistance': {
      // Weight
      if (data.weight) {
        parts.push(`${data.weight} ${data.weightUnit || 'lbs'}`);
      }
      // Sets x Reps
      if (data.sets && data.reps) {
        const repsStr = data.repsMax ? `${data.reps}-${data.repsMax}` : String(data.reps);
        parts.push(`${data.sets}x${repsStr}`);
      } else if (data.sets) {
        parts.push(`${data.sets} sets`);
      } else if (data.reps) {
        parts.push(`${data.reps} reps`);
      }
      break;
    }
    case 'cardio': {
      // Distance
      if (data.distance) {
        parts.push(`${data.distance} ${data.distanceUnit || 'miles'}`);
      }
      // Pace
      if (data.targetPace) {
        parts.push(`@ ${data.targetPace}`);
      }
      // Duration if no distance
      if (!data.distance && data.duration) {
        parts.push(formatDurationHuman(data.duration));
      }
      break;
    }
    case 'timed': {
      // Rounds x Duration
      if (data.rounds && data.duration) {
        parts.push(`${data.rounds}x${formatDurationHuman(data.duration)}`);
      } else if (data.duration) {
        parts.push(formatDurationHuman(data.duration));
      } else if (data.rounds) {
        parts.push(`${data.rounds} rounds`);
      }
      break;
    }
    case 'stretch': {
      // Duration + per side
      if (data.duration) {
        parts.push(formatDurationHuman(data.duration));
      }
      if (data.perSide) {
        parts.push('each side');
      }
      if (data.holdType) {
        parts.push(`(${data.holdType})`);
      }
      break;
    }
  }

  // Add intensity modifiers
  if (data.rpe) {
    parts.push(`RPE ${data.rpe}`);
  }

  return parts.join(' ') || template.charAt(0).toUpperCase() + template.slice(1);
}

/**
 * Parse duration string to seconds
 * Supports: "1:30", "90s", "1m", "1h 30m", "1.5h"
 */
export function parseDuration(str: string): number | null {
  if (!str) return null;
  str = str.trim().toLowerCase();

  // MM:SS format
  if (str.includes(':')) {
    const [mins, secs] = str.split(':').map(Number);
    if (!isNaN(mins) && !isNaN(secs)) {
      return mins * 60 + secs;
    }
  }

  // Seconds only: "90s" or "90"
  const secsMatch = str.match(/^(\d+)\s*s?$/);
  if (secsMatch) {
    return parseInt(secsMatch[1], 10);
  }

  // Minutes: "5m" or "5 min"
  const minsMatch = str.match(/^(\d+(?:\.\d+)?)\s*(?:m|min)$/);
  if (minsMatch) {
    return Math.round(parseFloat(minsMatch[1]) * 60);
  }

  // Hours: "1h", "1.5h", "1h 30m"
  const hoursMatch = str.match(/^(\d+(?:\.\d+)?)\s*h(?:\s*(\d+)\s*m)?$/);
  if (hoursMatch) {
    const hours = parseFloat(hoursMatch[1]);
    const mins = hoursMatch[2] ? parseInt(hoursMatch[2], 10) : 0;
    return Math.round(hours * 3600 + mins * 60);
  }

  return null;
}

/**
 * Format tempo as "down/pause/up/hold" string
 */
export function formatTempo(data: ExerciseData): string | null {
  const { tempoDown, tempoPause, tempoUp, tempoHold } = data;
  if (tempoDown || tempoPause || tempoUp || tempoHold) {
    return `${tempoDown || 0}/${tempoPause || 0}/${tempoUp || 0}/${tempoHold || 0}`;
  }
  return null;
}

/**
 * Parse tempo string "down/pause/up/hold" or "3010" format
 */
export function parseTempo(str: string): {
  tempoDown?: number;
  tempoPause?: number;
  tempoUp?: number;
  tempoHold?: number;
} | null {
  if (!str) return null;
  str = str.trim();

  // Slash format: "3/0/1/0"
  if (str.includes('/')) {
    const parts = str.split('/').map(Number);
    if (parts.length >= 4 && parts.every((n) => !isNaN(n))) {
      return {
        tempoDown: parts[0],
        tempoPause: parts[1],
        tempoUp: parts[2],
        tempoHold: parts[3],
      };
    }
  }

  // Compact format: "3010"
  if (/^\d{4}$/.test(str)) {
    return {
      tempoDown: parseInt(str[0], 10),
      tempoPause: parseInt(str[1], 10),
      tempoUp: parseInt(str[2], 10),
      tempoHold: parseInt(str[3], 10),
    };
  }

  return null;
}

/**
 * Check if a category has any populated fields in the data
 */
export function categoryHasData(category: FieldCategory, data: ExerciseData): boolean {
  const fields = FIELD_CATEGORIES[category].fields;
  return fields.some((field) => {
    const value = data[field as keyof ExerciseData];
    return value !== undefined && value !== null && value !== '';
  });
}

/**
 * Get the effective enabled categories, using defaults if not set
 */
export function getEnabledCategories(
  data: ExerciseData,
  template: ExerciseTemplate
): FieldCategory[] {
  return data.enabledCategories || getDefaultCategories(template);
}
