import { z } from 'zod';

/**
 * Schema for logging a strength-based set.
 */
export const strengthSetSchema = z.object({
  weight: z.number().positive('Weight must be positive').optional(),
  weightUnit: z.enum(['lbs', 'kg']).default('lbs'),
  reps: z.number().int().min(1, 'At least 1 rep required'),
  rir: z.number().int().min(0).max(10).optional(),
  rpe: z.number().min(1).max(10).optional(),
  isWarmup: z.boolean().default(false),
  isToFailure: z.boolean().default(false),
  isDropSet: z.boolean().default(false),
  notes: z.string().max(500).optional(),
});

export type StrengthSetFormData = z.infer<typeof strengthSetSchema>;

/**
 * Schema for logging a cardio-based set.
 */
export const cardioSetSchema = z.object({
  duration: z.number().int().positive('Duration must be positive').optional(),
  distance: z.number().positive('Distance must be positive').optional(),
  distanceUnit: z.enum(['miles', 'kilometers', 'meters', 'yards']).default('miles'),
  notes: z.string().max(500).optional(),
}).refine(
  data => data.duration || data.distance,
  { message: 'Either duration or distance is required' }
);

export type CardioSetFormData = z.infer<typeof cardioSetSchema>;

/**
 * Schema for logging a timed set (AMRAP, holds, etc.).
 */
export const timedSetSchema = z.object({
  duration: z.number().int().positive('Duration must be positive'),
  reps: z.number().int().min(0).optional(),
  rounds: z.number().int().min(1).optional(),
  notes: z.string().max(500).optional(),
});

export type TimedSetFormData = z.infer<typeof timedSetSchema>;

/**
 * Schema for completing a workout session.
 */
export const completeSessionSchema = z.object({
  overallRating: z.number().int().min(1).max(10).optional(),
  notes: z.string().max(1000).optional(),
  sleepHours: z.number().min(0).max(24).optional(),
  stressLevel: z.number().int().min(1).max(10).optional(),
  energyLevel: z.number().int().min(1).max(10).optional(),
  fasted: z.boolean().optional(),
});

export type CompleteSessionFormData = z.infer<typeof completeSessionSchema>;

/**
 * Schema for starting a workout session.
 */
export const startSessionSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255).optional(),
  routineId: z.number().int().positive().optional(),
  workoutId: z.number().int().positive().optional(),
});

export type StartSessionFormData = z.infer<typeof startSessionSchema>;

/**
 * Schema for creating a custom exercise definition.
 */
export const createExerciseDefinitionSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(255),
  exerciseCategory: z.enum(['strength', 'cardio', 'flexibility', 'plyometric']),
  primaryMuscleGroups: z.array(z.string()).min(1, 'At least one primary muscle group required'),
  secondaryMuscleGroups: z.array(z.string()).optional(),
  equipment: z.array(z.string()).optional(),
  description: z.string().max(2000).optional(),
  instructions: z.string().max(5000).optional(),
  movementPattern: z.enum(['push', 'pull', 'hinge', 'squat', 'carry', 'rotation']).optional(),
  isCompound: z.boolean().default(false),
  isUnilateral: z.boolean().default(false),
  difficultyLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
});

export type CreateExerciseDefinitionFormData = z.infer<typeof createExerciseDefinitionSchema>;

/**
 * Common feeling ratings for sets.
 */
export const feelingRatings = [
  { value: 'excellent', label: 'Excellent', color: '#34c759' },
  { value: 'good', label: 'Good', color: '#30d158' },
  { value: 'okay', label: 'Okay', color: '#ffd60a' },
  { value: 'bad', label: 'Bad', color: '#ff9f0a' },
  { value: 'tooHard', label: 'Too Hard', color: '#ff3b30' },
] as const;

/**
 * Weight unit options.
 */
export const weightUnits = [
  { value: 'lbs', label: 'lbs' },
  { value: 'kg', label: 'kg' },
] as const;

/**
 * Distance unit options.
 */
export const distanceUnits = [
  { value: 'miles', label: 'miles' },
  { value: 'kilometers', label: 'km' },
  { value: 'meters', label: 'm' },
  { value: 'yards', label: 'yards' },
] as const;
