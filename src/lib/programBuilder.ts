import api from './api';
import type { ExerciseData, FieldCategory } from './exerciseFields';

// Re-export types from exerciseFields for convenience
export type { ExerciseData, FieldCategory };

// Exercise type enums
export type ExerciseType = 'cardio' | 'timed' | 'resistance' | 'stretch';
export type DistanceUnit = 'miles' | 'kilometers' | 'meters' | 'yards';
export type WeightUnit = 'lbs' | 'kg';
export type Terrain = 'flat' | 'hilly' | 'trail' | 'track' | 'treadmill' | 'indoor';
export type Intensity = 'low' | 'moderate' | 'high' | 'max_effort';

// Nested field types
export interface CardioFields {
  distance?: number | null;
  distanceUnit?: DistanceUnit | null;
  targetPace?: string | null;
  targetDuration?: number | null;
  targetHeartRateZone?: number | null;
  incline?: number | null;
  resistance?: number | null;
  strokeRate?: number | null;
  intervals?: number | null;
  restBetweenIntervals?: number | null;
  terrain?: Terrain | null;
}

export interface TimedFields {
  duration?: number | null;
  targetReps?: number | null;
  rounds?: number | null;
  restBetweenRounds?: number | null;
  intensity?: Intensity | null;
}

export interface ResistanceFields {
  sets?: number | null;
  reps?: number | null;
  repsMax?: number | null;
  restBetweenSets?: number | null;
  tempoDown?: number | null;
  tempoPause?: number | null;
  tempoUp?: number | null;
  tempoHold?: number | null;
  rpe?: number | null;
  percentOfMax?: number | null;
  isDropSet?: boolean | null;
  isSupersetWith?: number | null;
  isWarmup?: boolean | null;
}

// Type definitions matching backend models
export interface ExerciseResponse {
  id: number;
  name: string;
  exerciseType: ExerciseType;
  orderIndex: number;
  notes?: string | null;
  weight?: number | null;
  weightUnit?: WeightUnit | null;
  equipment?: string | null;
  // Unified data field (preferred for new code)
  data?: ExerciseData | null;
  // Legacy separate fields (for backward compatibility)
  cardioFields?: CardioFields | null;
  timedFields?: TimedFields | null;
  resistanceFields?: ResistanceFields | null;
}

export interface SessionResponse {
  id: number;
  name: string;
  orderIndex: number;
  scheduledDays: number[];
  dayOrderIndex: number;
  exercises: ExerciseResponse[];
}

export interface WeekResponse {
  id: number;
  label: string;
  orderIndex: number;
  durationWeeks: number;
  sessions: SessionResponse[];
}

export interface ProgramDetailResponse {
  id: number;
  name: string;
  isActive: boolean;
  startDate?: string | null;
  repeats: boolean;
  weeks: WeekResponse[];
}

// Request types
export interface UpdateProgramRequest {
  name?: string;
  startDate?: string | null;
  repeats?: boolean;
}

export interface CreateWeekRequest {
  label: string;
  orderIndex?: number;
  durationWeeks?: number;
}

export interface UpdateWeekRequest {
  label?: string;
  orderIndex?: number;
  durationWeeks?: number;
}

export interface CreateSessionRequest {
  name: string;
  orderIndex?: number;
  scheduledDays?: number[];
}

export interface UpdateSessionRequest {
  name?: string;
  orderIndex?: number;
  scheduledDays?: number[];
  dayOrderIndex?: number;
  weekId?: number;
}

export interface CreateExerciseRequest {
  name: string;
  exerciseType: ExerciseType;
  orderIndex?: number;
  notes?: string | null;
  weight?: number | null;
  weightUnit?: WeightUnit | null;
  equipment?: string | null;
  // Unified data field (preferred for new code)
  data?: ExerciseData | null;
  // Legacy separate fields (for backward compatibility)
  cardioFields?: CardioFields | null;
  timedFields?: TimedFields | null;
  resistanceFields?: ResistanceFields | null;
}

export interface UpdateExerciseRequest {
  name?: string;
  exerciseType?: ExerciseType;
  orderIndex?: number;
  notes?: string | null;
  weight?: number | null;
  weightUnit?: WeightUnit | null;
  equipment?: string | null;
  sessionId?: number;
  // Unified data field (preferred for new code)
  data?: ExerciseData | null;
  // Legacy separate fields (for backward compatibility)
  cardioFields?: CardioFields | null;
  timedFields?: TimedFields | null;
  resistanceFields?: ResistanceFields | null;
}

export interface ExerciseSuggestion {
  name: string;
  exerciseType: ExerciseType;
  sets?: number | null;
  reps?: number | null;
  weight?: number | null;
}

/**
 * Exercise variant for autocomplete with full details.
 * Includes a human-readable label like "225 lbs 4x10" for display.
 */
export interface ExerciseVariant {
  name: string;
  exerciseType: ExerciseType;
  sets?: number | null;
  reps?: number | null;
  weight?: number | null;
  weightUnit?: WeightUnit | null;
  variantLabel: string;
}

// API functions

// Program operations
export async function getProgram(programId: number): Promise<ProgramDetailResponse> {
  const response = await api.get<ProgramDetailResponse>(`/api/programs/${programId}`);
  return response.data;
}

export async function updateProgramName(programId: number, name: string): Promise<void> {
  await api.patch(`/api/programs/${programId}/name`, { name });
}

export async function updateProgram(programId: number, data: UpdateProgramRequest): Promise<void> {
  await api.patch(`/api/programs/${programId}`, data);
}

// Exercise search
export async function searchExercises(query: string): Promise<ExerciseSuggestion[]> {
  const response = await api.get<ExerciseSuggestion[]>(`/api/exercises/search`, {
    params: { query }
  });
  return response.data;
}

/**
 * Search exercises with variants for intelligent autocomplete.
 * Returns multiple entries per exercise name with different weight/set/rep combinations.
 */
export async function searchExerciseVariants(query: string): Promise<ExerciseVariant[]> {
  const response = await api.get<ExerciseVariant[]>(`/api/exercises/search/variants`, {
    params: { query }
  });
  return response.data;
}

// Week operations
export async function createWeek(programId: number, data: CreateWeekRequest): Promise<WeekResponse> {
  const response = await api.post<WeekResponse>(`/api/programs/${programId}/weeks`, data);
  return response.data;
}

export async function updateWeek(weekId: number, data: UpdateWeekRequest): Promise<WeekResponse> {
  const response = await api.patch<WeekResponse>(`/api/weeks/${weekId}`, data);
  return response.data;
}

export async function deleteWeek(weekId: number): Promise<void> {
  await api.delete(`/api/weeks/${weekId}`);
}

// Session operations
export async function createSession(weekId: number, data: CreateSessionRequest): Promise<SessionResponse> {
  const response = await api.post<SessionResponse>(`/api/weeks/${weekId}/sessions`, data);
  return response.data;
}

export async function updateSession(sessionId: number, data: UpdateSessionRequest): Promise<SessionResponse> {
  const response = await api.patch<SessionResponse>(`/api/sessions/${sessionId}`, data);
  return response.data;
}

export async function deleteSession(sessionId: number): Promise<void> {
  await api.delete(`/api/sessions/${sessionId}`);
}

// Exercise operations
export async function createExercise(sessionId: number, data: CreateExerciseRequest): Promise<ExerciseResponse> {
  const response = await api.post<ExerciseResponse>(`/api/sessions/${sessionId}/exercises`, data);
  return response.data;
}

export async function updateExercise(exerciseId: number, data: UpdateExerciseRequest): Promise<ExerciseResponse> {
  const response = await api.patch<ExerciseResponse>(`/api/exercises/${exerciseId}`, data);
  return response.data;
}

export async function deleteExercise(exerciseId: number): Promise<void> {
  await api.delete(`/api/exercises/${exerciseId}`);
}

// Reorder types for drag-and-drop
export interface ReorderItem {
  id: number;
  orderIndex: number;
  parentId?: number;
}

export interface BatchReorderRequest {
  items: ReorderItem[];
}

// Reorder operations
export async function reorderWeeks(programId: number, items: ReorderItem[]): Promise<void> {
  await api.patch(`/api/programs/${programId}/weeks/reorder`, { items });
}

export async function reorderSessions(items: ReorderItem[]): Promise<void> {
  await api.patch('/api/sessions/reorder', { items });
}

export async function reorderExercises(items: ReorderItem[]): Promise<void> {
  await api.patch('/api/exercises/reorder', { items });
}

// Copy operations
export async function copySession(sessionId: number, targetWeekId: number): Promise<SessionResponse> {
  const response = await api.post<SessionResponse>(`/api/sessions/${sessionId}/copy`, { targetWeekId });
  return response.data;
}

export async function copyExercise(exerciseId: number, targetSessionId: number): Promise<ExerciseResponse> {
  const response = await api.post<ExerciseResponse>(`/api/exercises/${exerciseId}/copy`, { targetSessionId });
  return response.data;
}

// ==================== User Exercise Library ====================

export interface UserExerciseResponse {
  id: number;
  name: string;
  exerciseType: ExerciseType;
  equipment?: string | null;
  data: ExerciseData;
  lastUsedAt: string;
  useCount: number;
}

export interface UpdateUserExerciseRequest {
  name: string;
}

/**
 * Get all exercises in the user's library
 */
export async function getUserExercises(): Promise<UserExerciseResponse[]> {
  const response = await api.get<UserExerciseResponse[]>('/api/user-exercises');
  return response.data;
}

/**
 * Update the name of a user exercise in their library.
 * Also updates all exercises in their routines with the old name.
 */
export async function updateUserExerciseName(id: number, name: string): Promise<UserExerciseResponse> {
  const response = await api.patch<UserExerciseResponse>(`/api/user-exercises/${id}`, { name });
  return response.data;
}

/**
 * Delete an exercise from the user's library.
 * Does NOT delete exercises from routines.
 */
export async function deleteUserExercise(id: number): Promise<void> {
  await api.delete(`/api/user-exercises/${id}`);
}
