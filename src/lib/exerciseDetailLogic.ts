/**
 * Pure functions for ExerciseDetail page calculations and transformations.
 * Extracted from ExerciseDetail.tsx to improve maintainability and testability.
 */

import type { GroupedProgressResponse, ProgressDataPoint } from './sessionTracking';

// ==================== Types ====================

export interface ExerciseStats {
  totalSessions: number;
  // Resistance stats
  totalVolume: number;
  bestWeight: number;
  bestWeightUnit: string;
  bestWeightReps: number | null;
  // Cardio stats
  totalDistance: number;
  bestPace: number;
  distanceUnit: string;
  // Timed stats
  totalDuration: number;
  bestDuration: number;
  // General
  currentStreak: number;
}

export type TimeRange = '30d' | '90d' | '6m' | '1y' | 'all';

export interface TimeRangeOption {
  value: TimeRange;
  label: string;
  days: number | null;
}

export const TIME_RANGE_OPTIONS: TimeRangeOption[] = [
  { value: '30d', label: '30D', days: 30 },
  { value: '90d', label: '90D', days: 90 },
  { value: '6m', label: '6M', days: 180 },
  { value: '1y', label: '1Y', days: 365 },
  { value: 'all', label: 'All', days: null },
];

// ==================== Stats Calculation ====================

const DEFAULT_STATS: ExerciseStats = {
  totalSessions: 0,
  totalVolume: 0,
  bestWeight: 0,
  bestWeightUnit: 'lbs',
  bestWeightReps: null,
  totalDistance: 0,
  bestPace: 0,
  distanceUnit: 'mi',
  totalDuration: 0,
  bestDuration: 0,
  currentStreak: 0,
};

/**
 * Calculate the current streak in weeks based on workout dates.
 * Counts consecutive weeks with at least one workout, starting from the most recent.
 */
function calculateStreak(sortedDates: Date[]): number {
  if (sortedDates.length === 0) return 0;

  const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
  const mostRecentWorkout = sortedDates[0];

  // Start from the week containing the most recent workout
  const weekStart = new Date(mostRecentWorkout);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  weekStart.setHours(0, 0, 0, 0);

  // Check if most recent workout is more than 2 weeks ago (streak broken)
  const now = new Date();
  const daysSinceLast = Math.floor((now.getTime() - mostRecentWorkout.getTime()) / (24 * 60 * 60 * 1000));
  if (daysSinceLast > 14) return 0;

  // Count consecutive weeks with activity going backwards
  let streak = 0;
  let currentWeekStart = new Date(weekStart);

  for (let i = 0; i < 52; i++) {
    const weekEnd = new Date(currentWeekStart.getTime() + oneWeekMs);
    const hasActivityInWeek = sortedDates.some(d => d >= currentWeekStart && d < weekEnd);

    if (hasActivityInWeek) {
      streak++;
      currentWeekStart = new Date(currentWeekStart.getTime() - oneWeekMs);
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Calculate stats from grouped progress data based on exercise type.
 */
export function calculateStats(data: GroupedProgressResponse | null): ExerciseStats {
  if (!data || Object.keys(data.groups).length === 0) {
    return DEFAULT_STATS;
  }

  // Flatten all data points
  const allPoints: ProgressDataPoint[] = Object.values(data.groups).flat();

  // Unique session dates and streak calculation
  const uniqueDates = new Set(allPoints.map(p => new Date(p.performedAt).toDateString()));
  const totalSessions = uniqueDates.size;

  const sortedDates = Array.from(uniqueDates)
    .map(d => new Date(d))
    .sort((a, b) => b.getTime() - a.getTime());

  const currentStreak = calculateStreak(sortedDates);

  // Type-specific calculations
  if (data.exerciseType === 'cardio') {
    return calculateCardioStats(allPoints, totalSessions, currentStreak);
  }

  if (data.exerciseType === 'timed') {
    return calculateTimedStats(allPoints, totalSessions, currentStreak);
  }

  return calculateResistanceStats(data.groups, totalSessions, currentStreak);
}

function calculateCardioStats(
  points: ProgressDataPoint[],
  totalSessions: number,
  currentStreak: number
): ExerciseStats {
  let totalDistance = 0;
  let totalDuration = 0;
  let bestPace = Infinity;
  let distanceUnit = 'mi';

  for (const point of points) {
    if (point.distance) {
      totalDistance += point.distance;
      distanceUnit = point.distanceUnit || 'mi';
    }
    if (point.duration) {
      totalDuration += point.duration;
      if (point.distance && point.distance > 0) {
        const pace = point.duration / point.distance;
        if (pace < bestPace) bestPace = pace;
      }
    }
  }

  return {
    ...DEFAULT_STATS,
    totalSessions,
    totalDistance,
    totalDuration,
    bestPace: bestPace === Infinity ? 0 : bestPace,
    distanceUnit,
    currentStreak,
  };
}

function calculateTimedStats(
  points: ProgressDataPoint[],
  totalSessions: number,
  currentStreak: number
): ExerciseStats {
  let totalDuration = 0;
  let bestDuration = 0;

  for (const point of points) {
    if (point.duration) {
      totalDuration += point.duration;
      if (point.duration > bestDuration) bestDuration = point.duration;
    }
  }

  return {
    ...DEFAULT_STATS,
    totalSessions,
    totalDuration,
    bestDuration,
    currentStreak,
  };
}

function calculateResistanceStats(
  groups: Record<string, ProgressDataPoint[]>,
  totalSessions: number,
  currentStreak: number
): ExerciseStats {
  let totalVolume = 0;
  let bestWeight = 0;
  let bestWeightUnit = 'lbs';
  let bestWeightReps: number | null = null;

  for (const [group, points] of Object.entries(groups)) {
    const match = group.match(/(\d+)x(\d+)/);
    const sets = match ? parseInt(match[1]) : 1;
    const reps = match ? parseInt(match[2]) : 1;

    for (const point of points) {
      if (point.weight) {
        totalVolume += point.weight * sets * reps;

        if (point.weight > bestWeight) {
          bestWeight = point.weight;
          bestWeightUnit = point.weightUnit || 'lbs';
          bestWeightReps = reps;
        }
      }
    }
  }

  return {
    ...DEFAULT_STATS,
    totalSessions,
    totalVolume,
    bestWeight,
    bestWeightUnit,
    bestWeightReps,
    currentStreak,
  };
}

// ==================== Chart Transformation ====================

/**
 * Get display label for a set/rep key.
 * "1x1" represents a max effort single (1RM), displayed as "Max (1RM)" for clarity.
 */
export function getLineLabel(key: string): string {
  return key === '1x1' ? 'Max (1RM)' : key;
}

/**
 * Transform grouped progress data for Recharts.
 */
export function transformForChart(
  data: GroupedProgressResponse | null
): Array<Record<string, string | number>> {
  if (!data || Object.keys(data.groups).length === 0) return [];

  const dateMap = new Map<string, Record<string, string | number>>();
  const exerciseType = data.exerciseType;

  for (const [group, points] of Object.entries(data.groups)) {
    const lineKey = getLineLabel(group);

    for (const point of points) {
      const date = new Date(point.performedAt);
      const dateKey = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      const existing = dateMap.get(point.performedAt) || {
        date: dateKey,
        fullDate: point.performedAt,
      };

      if (exerciseType === 'cardio' || exerciseType === 'timed') {
        if (point.duration) {
          existing[lineKey] = point.duration;
        }
      } else if (point.weight) {
        existing[lineKey] = point.weight;
      }

      dateMap.set(point.performedAt, existing);
    }
  }

  return Array.from(dateMap.values()).sort(
    (a, b) => new Date(a.fullDate as string).getTime() - new Date(b.fullDate as string).getTime()
  );
}

/**
 * Filter chart data by time range.
 */
export function filterByTimeRange(
  data: Array<Record<string, string | number>>,
  range: TimeRange
): Array<Record<string, string | number>> {
  const option = TIME_RANGE_OPTIONS.find(o => o.value === range);
  if (!option || option.days === null) return data;

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - option.days);

  return data.filter(point => {
    const pointDate = new Date(point.fullDate as string);
    return pointDate >= cutoffDate;
  });
}

// ==================== Formatting ====================

/**
 * Format large numbers (e.g., 45200 -> "45.2k").
 */
export function formatLargeNumber(num: number): string {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}k`;
  }
  return num.toLocaleString();
}

/**
 * Format pace (seconds per mile/km) to min:sec format.
 */
export function formatPace(secondsPerUnit: number): string {
  if (secondsPerUnit <= 0) return '--';
  const mins = Math.floor(secondsPerUnit / 60);
  const secs = Math.round(secondsPerUnit % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format duration for chart Y-axis (mm:ss format).
 */
export function formatChartDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
