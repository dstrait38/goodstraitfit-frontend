import api from './api';
import { formatDurationHuman } from '../utils/durationUtils';

// ==================== Type Definitions ====================

/** Session log status */
export type SessionLogStatus = 'active' | 'completed';

/** Feeling rating for a set */
export type FeelingRating = 'excellent' | 'good' | 'okay' | 'bad' | 'tooHard';

/** PR types supported by the system */
export type PRType = '1rm' | 'e1rm' | '3rm' | '5rm' | '10rm' | 'max_reps' | 'max_volume' | 'max_distance';

/** Exercise categories in the library */
export type ExerciseCategory = 'strength' | 'cardio' | 'flexibility' | 'plyometric';

/** Difficulty levels */
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

// ==================== Session Conditions ====================

export interface SessionConditions {
  sleepHours?: number;
  stressLevel?: number;  // 1-10
  energyLevel?: number;  // 1-10
  fasted?: boolean;
}

// ==================== Session Log ====================

export interface SessionLogResponse {
  id: number;
  userId: number;
  programId?: number;
  sessionId?: number;
  name?: string;
  startedAt: string;  // ISO-8601 UTC
  completedAt?: string;
  durationSeconds?: number;
  overallRating?: number;  // 1-10
  totalVolume: number;
  totalSets: number;
  exercisesCompleted: number;
  notes?: string;
  conditions?: SessionConditions;  // Session conditions (sleep, stress, energy, fasted)
  sets: SetLogResponse[];
}

export interface StartSessionLogRequest {
  programId?: number;
  sessionId?: number;
  name?: string;
}

export interface CompleteSessionLogRequest {
  overallRating?: number;
  notes?: string;
  conditions?: SessionConditions;
}

// ==================== Set Logs ====================

export interface SetLogResponse {
  id: number;
  exerciseName: string;
  exerciseType: string;
  setNumber: number;
  orderInSession: number;
  performedAt: string;
  weight?: number;
  weightUnit?: string;
  reps?: number;
  rir?: number;
  rpe?: number;
  duration?: number;
  distance?: number;
  distanceUnit?: string;
  rounds?: number;
  feelingRating?: FeelingRating;
  hitTarget?: boolean;
  notes?: string;
  isPR: boolean;
}

export interface LogSetRequest {
  exerciseId?: number;
  exerciseDefinitionId?: number;
  exerciseName: string;
  exerciseType: string;
  setNumber: number;
  orderInSession: number;
  weight?: number;
  weightUnit?: string;
  reps?: number;
  rir?: number;
  rpe?: number;
  isWarmup?: boolean;
  isToFailure?: boolean;
  isDropSet?: boolean;
  duration?: number;
  distance?: number;
  distanceUnit?: string;
  rounds?: number;
  feelingRating?: FeelingRating;
  notes?: string;
}

export interface UpdateSetRequest {
  weight?: number;
  weightUnit?: string;
  reps?: number;
  rir?: number;
  rpe?: number;
  duration?: number;
  distance?: number;
  feelingRating?: FeelingRating;
  hitTarget?: boolean;
  notes?: string;
}

// ==================== Personal Records ====================

export interface PersonalRecordResponse {
  id: number;
  exerciseName: string;
  prType: PRType;
  value: number;
  valueUnit?: string;
  reps?: number;
  weight?: number;
  weightUnit?: string;
  achievedAt: string;
  isCurrent: boolean;
}

// ==================== Grouped Progress (for charts) ====================

/** Single data point for progress chart visualization */
export interface ProgressDataPoint {
  id: number;
  performedAt: string;  // ISO-8601
  // Resistance fields
  weight?: number;
  weightUnit?: string;
  // Cardio fields
  distance?: number;
  distanceUnit?: string;
  duration?: number;  // seconds
  // Timed fields
  rounds?: number;
  // General
  notes?: string;
}

/** Progress data grouped by sets/reps combinations (e.g., "4x10", "3x8", "1x1") */
export interface GroupedProgressResponse {
  exerciseName: string;
  exerciseType: string;
  groups: Record<string, ProgressDataPoint[]>;  // key format: "4x10", "1x1" (display as "Max")
}

// ==================== Exercise Definitions ====================

export interface ExerciseDefinitionResponse {
  id: number;
  name: string;
  slug: string;
  description?: string;
  instructions?: string;
  exerciseCategory: ExerciseCategory;
  primaryMuscleGroups: string[];
  secondaryMuscleGroups: string[];
  equipment: string[];
  movementPattern?: string;
  isCompound: boolean;
  isUnilateral: boolean;
  difficultyLevel?: DifficultyLevel;
  videoUrl?: string;
  imageUrl?: string;
  isSystem: boolean;
}

export interface CreateExerciseDefinitionRequest {
  name: string;
  exerciseCategory: ExerciseCategory;
  primaryMuscleGroups: string[];
  secondaryMuscleGroups?: string[];
  equipment?: string[];
  description?: string;
  instructions?: string;
  movementPattern?: string;
  isCompound?: boolean;
  isUnilateral?: boolean;
  difficultyLevel?: DifficultyLevel;
}

// ==================== API Functions: Session Logs ====================

/**
 * Start a new session log.
 */
export async function startSessionLog(request: StartSessionLogRequest = {}): Promise<SessionLogResponse> {
  const response = await api.post<SessionLogResponse>('/api/v1/session-logs', request);
  return response.data;
}

/**
 * Get paginated list of user's session logs.
 */
export async function getSessionLogs(limit = 20, offset = 0): Promise<SessionLogResponse[]> {
  const response = await api.get<SessionLogResponse[]>('/api/v1/session-logs', {
    params: { limit, offset }
  });
  return response.data;
}

/**
 * Get a specific session log with all its sets.
 */
export async function getSessionLog(sessionLogId: number): Promise<SessionLogResponse> {
  const response = await api.get<SessionLogResponse>(`/api/v1/session-logs/${sessionLogId}`);
  return response.data;
}

/**
 * Complete a session log.
 */
export async function completeSessionLog(
  sessionLogId: number,
  request: CompleteSessionLogRequest = {}
): Promise<SessionLogResponse> {
  const response = await api.patch<SessionLogResponse>(
    `/api/v1/session-logs/${sessionLogId}`,
    request
  );
  return response.data;
}

/**
 * Delete a session log.
 */
export async function deleteSessionLog(sessionLogId: number): Promise<void> {
  await api.delete(`/api/v1/session-logs/${sessionLogId}`);
}

// ==================== API Functions: Set Logs ====================

/**
 * Log a new set during a session log.
 */
export async function logSet(sessionLogId: number, request: LogSetRequest): Promise<SetLogResponse> {
  const response = await api.post<SetLogResponse>(
    `/api/v1/session-logs/${sessionLogId}/sets`,
    request
  );
  return response.data;
}

/**
 * Get all sets for a session log.
 */
export async function getSessionLogSets(sessionLogId: number): Promise<SetLogResponse[]> {
  const response = await api.get<SetLogResponse[]>(`/api/v1/session-logs/${sessionLogId}/sets`);
  return response.data;
}

/**
 * Update a set.
 */
export async function updateSet(
  sessionLogId: number,
  setId: number,
  request: UpdateSetRequest
): Promise<SetLogResponse> {
  const response = await api.patch<SetLogResponse>(
    `/api/v1/session-logs/${sessionLogId}/sets/${setId}`,
    request
  );
  return response.data;
}

/**
 * Delete a set.
 */
export async function deleteSet(sessionLogId: number, setId: number): Promise<void> {
  await api.delete(`/api/v1/session-logs/${sessionLogId}/sets/${setId}`);
}

// ==================== API Functions: Exercise History & PRs ====================

/**
 * Get exercise history for a specific exercise.
 */
export async function getExerciseHistory(
  exerciseName: string,
  limit = 50
): Promise<SetLogResponse[]> {
  const response = await api.get<SetLogResponse[]>(
    `/api/v1/exercises/${encodeURIComponent(exerciseName)}/history`,
    { params: { limit } }
  );
  return response.data;
}

/**
 * Get personal records for a specific exercise.
 */
export async function getExercisePRs(exerciseName: string): Promise<PersonalRecordResponse[]> {
  const response = await api.get<PersonalRecordResponse[]>(
    `/api/v1/exercises/${encodeURIComponent(exerciseName)}/personal-records`
  );
  return response.data;
}

/**
 * Get all current personal records for the user.
 */
export async function getPersonalRecords(): Promise<PersonalRecordResponse[]> {
  const response = await api.get<PersonalRecordResponse[]>('/api/v1/personal-records');
  return response.data;
}

/**
 * Get progress data grouped by sets/reps combinations for charting.
 * Returns data organized like: { "4x10": [...], "3x8": [...], "1x1": [...] }
 * Note: "1x1" should be displayed as "Max" on the frontend.
 */
export async function getGroupedProgress(exerciseName: string): Promise<GroupedProgressResponse> {
  const response = await api.get<GroupedProgressResponse>(
    `/api/progress/${encodeURIComponent(exerciseName)}/grouped`
  );
  return response.data;
}

// ==================== API Functions: Exercise Definitions ====================

/**
 * Search exercise definitions.
 */
export async function searchExerciseDefinitions(params: {
  q?: string;
  muscle?: string;
  equipment?: string;
  category?: ExerciseCategory;
  limit?: number;
} = {}): Promise<ExerciseDefinitionResponse[]> {
  const response = await api.get<ExerciseDefinitionResponse[]>('/api/v1/exercise-definitions', {
    params
  });
  return response.data;
}

/**
 * Get popular exercises.
 */
export async function getPopularExercises(limit = 20): Promise<ExerciseDefinitionResponse[]> {
  const response = await api.get<ExerciseDefinitionResponse[]>(
    '/api/v1/exercise-definitions/popular',
    { params: { limit } }
  );
  return response.data;
}

/**
 * Get an exercise definition by ID.
 */
export async function getExerciseDefinition(id: number): Promise<ExerciseDefinitionResponse> {
  const response = await api.get<ExerciseDefinitionResponse>(`/api/v1/exercise-definitions/${id}`);
  return response.data;
}

/**
 * Get an exercise definition by slug.
 */
export async function getExerciseDefinitionBySlug(slug: string): Promise<ExerciseDefinitionResponse> {
  const response = await api.get<ExerciseDefinitionResponse>(
    `/api/v1/exercise-definitions/slug/${encodeURIComponent(slug)}`
  );
  return response.data;
}

/**
 * Get exercises by muscle group.
 */
export async function getExercisesByMuscle(
  muscleGroup: string,
  limit = 50
): Promise<ExerciseDefinitionResponse[]> {
  const response = await api.get<ExerciseDefinitionResponse[]>(
    `/api/v1/exercise-definitions/muscle/${encodeURIComponent(muscleGroup)}`,
    { params: { limit } }
  );
  return response.data;
}

/**
 * Get all available muscle groups.
 */
export async function getMuscleGroups(): Promise<string[]> {
  const response = await api.get<string[]>('/api/v1/exercise-definitions/muscle-groups');
  return response.data;
}

/**
 * Get all available equipment types.
 */
export async function getEquipmentTypes(): Promise<string[]> {
  const response = await api.get<string[]>('/api/v1/exercise-definitions/equipment');
  return response.data;
}

/**
 * Create a custom exercise definition.
 */
export async function createExerciseDefinition(
  request: CreateExerciseDefinitionRequest
): Promise<ExerciseDefinitionResponse> {
  const response = await api.post<ExerciseDefinitionResponse>(
    '/api/v1/exercise-definitions',
    request
  );
  return response.data;
}

// ==================== Last Performance & Weight Suggestion ====================

/**
 * Last performance data for an exercise.
 */
export interface LastPerformance {
  exerciseName: string;
  sets: SetLogResponse[];
  avgWeight: number;
  avgReps: number;
  avgRPE: number | null;
  performedAt: string;
  hitTarget: boolean;
}

/**
 * Get the last working sets for an exercise (excluding warmups).
 * Returns data from the most recent session where this exercise was performed.
 */
export async function getLastPerformance(exerciseName: string): Promise<LastPerformance | null> {
  try {
    const history = await getExerciseHistory(exerciseName, 20);
    if (history.length === 0) return null;

    // Filter out warmup sets and drop sets
    const workingSets = history.filter(s => !s.notes?.toLowerCase().includes('warmup'));
    if (workingSets.length === 0) return null;

    // Get the most recent session's sets (all sets from same performedAt date)
    const mostRecentDate = workingSets[0].performedAt.split('T')[0];
    const lastSessionSets = workingSets.filter(s => s.performedAt.startsWith(mostRecentDate));

    // Calculate averages
    const weights = lastSessionSets.map(s => s.weight).filter((w): w is number => w !== undefined);
    const reps = lastSessionSets.map(s => s.reps).filter((r): r is number => r !== undefined);
    const rpes = lastSessionSets.map(s => s.rpe).filter((r): r is number => r !== undefined);

    const avgWeight = weights.length > 0 ? weights.reduce((a, b) => a + b, 0) / weights.length : 0;
    const avgReps = reps.length > 0 ? reps.reduce((a, b) => a + b, 0) / reps.length : 0;
    const avgRPE = rpes.length > 0 ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null;

    // Check if user hit their target (based on hitTarget field or all sets having reps)
    const hitTarget = lastSessionSets.every(s => s.hitTarget !== false && (s.reps || 0) > 0);

    return {
      exerciseName,
      sets: lastSessionSets,
      avgWeight,
      avgReps,
      avgRPE,
      performedAt: workingSets[0].performedAt,
      hitTarget,
    };
  } catch {
    return null;
  }
}

/**
 * Weight suggestion result.
 */
export interface WeightSuggestion {
  suggestedWeight: number;
  reason: string;
  confidence: 'high' | 'medium' | 'low';
}

/**
 * Round weight to nearest increment (default 5 lbs or 2.5 kg).
 */
function roundToNearest(value: number, increment: number): number {
  return Math.round(value / increment) * increment;
}

/**
 * Suggest a weight for an exercise based on history and target reps.
 */
export async function suggestWeight(
  exerciseName: string,
  targetReps: number,
  weightUnit: 'lbs' | 'kg' = 'lbs'
): Promise<WeightSuggestion | null> {
  const lastPerformance = await getLastPerformance(exerciseName);
  if (!lastPerformance || lastPerformance.avgWeight === 0) {
    return null;
  }

  const { avgWeight, avgReps, avgRPE, hitTarget } = lastPerformance;
  const increment = weightUnit === 'lbs' ? 5 : 2.5;

  // If they didn't hit their target last time, suggest the same weight
  if (!hitTarget) {
    return {
      suggestedWeight: roundToNearest(avgWeight, increment),
      reason: 'Same as last time (missed reps)',
      confidence: 'high',
    };
  }

  // If RPE was consistently low (< 7), suggest a small increase
  if (avgRPE !== null && avgRPE < 7) {
    const newWeight = roundToNearest(avgWeight * 1.025, increment); // +2.5%
    if (newWeight > avgWeight) {
      return {
        suggestedWeight: newWeight,
        reason: 'Increase (+2.5%) - felt easy',
        confidence: 'medium',
      };
    }
  }

  // If target reps are significantly different, adjust weight
  // Using a simple linear model: higher reps = lower weight
  if (Math.abs(targetReps - avgReps) > 2) {
    // Rough estimate: ~5% weight change per 2 rep difference
    const repDiff = avgReps - targetReps;
    const adjustment = 1 + (repDiff * 0.025); // 2.5% per rep
    const newWeight = roundToNearest(avgWeight * adjustment, increment);

    if (newWeight !== avgWeight) {
      const direction = newWeight > avgWeight ? 'more' : 'less';
      return {
        suggestedWeight: newWeight,
        reason: `Adjusted for ${targetReps} reps (${direction} weight)`,
        confidence: 'medium',
      };
    }
  }

  // Default: suggest the same weight
  return {
    suggestedWeight: roundToNearest(avgWeight, increment),
    reason: 'Same as last time',
    confidence: 'high',
  };
}

// ==================== Utility Functions ====================

/**
 * Format duration in seconds to human-readable string.
 * Re-exported from durationUtils for backwards compatibility.
 */
export const formatDuration = formatDurationHuman;

/**
 * Format date string to localized display format.
 */
export function formatSessionDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

/**
 * Get relative time string (e.g., "2 hours ago").
 */
export function getRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatSessionDate(isoString);
}

/**
 * Format weight with unit.
 */
export function formatWeight(weight: number, unit = 'lbs'): string {
  return `${weight} ${unit}`;
}

/**
 * Format a set summary (e.g., "135 lbs × 10").
 */
export function formatSetSummary(set: SetLogResponse): string {
  if (set.exerciseType === 'cardio') {
    const parts: string[] = [];
    if (set.distance) parts.push(`${set.distance} ${set.distanceUnit || 'mi'}`);
    if (set.duration) parts.push(formatDuration(set.duration));
    return parts.join(' • ') || 'Completed';
  }

  if (set.exerciseType === 'timed') {
    const parts: string[] = [];
    if (set.duration) parts.push(formatDuration(set.duration));
    if (set.rounds) parts.push(`${set.rounds} rounds`);
    if (set.reps) parts.push(`${set.reps} reps`);
    return parts.join(' • ') || 'Completed';
  }

  // Resistance-based
  const parts: string[] = [];
  if (set.weight) {
    parts.push(formatWeight(set.weight, set.weightUnit));
  } else if (set.reps) {
    // Show "BW" for bodyweight exercises with reps but no weight
    parts.push('BW');
  }
  if (set.reps) parts.push(`× ${set.reps}`);
  return parts.join(' ') || 'Completed';
}

/**
 * Get display label for PR type.
 */
export function getPRTypeLabel(prType: PRType): string {
  const labels: Record<PRType, string> = {
    '1rm': '1 Rep Max',
    'e1rm': 'Est. 1RM',
    '3rm': '3 Rep Max',
    '5rm': '5 Rep Max',
    '10rm': '10 Rep Max',
    'max_reps': 'Max Reps',
    'max_volume': 'Max Volume',
    'max_distance': 'Max Distance'
  };
  return labels[prType] || prType;
}
