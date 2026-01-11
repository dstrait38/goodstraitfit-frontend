import { type SetLogResponse } from './sessionTracking';

/**
 * Plateau detection result.
 */
export interface PlateauResult {
  isPlateaued: boolean;
  weeksSinceProgress: number;
  lastProgressDate: string | null;
  currentBest: { weight: number; reps: number } | null;
  suggestion: PlateauStrategy | null;
}

/**
 * Strategy to break through a plateau.
 */
export interface PlateauStrategy {
  id: string;
  title: string;
  description: string;
  icon: 'plus' | 'layers' | 'refresh' | 'shuffle';
}

const PLATEAU_STRATEGIES: PlateauStrategy[] = [
  {
    id: 'add_volume',
    title: 'Add Volume',
    description: 'Add 1-2 extra sets to increase training stimulus',
    icon: 'plus',
  },
  {
    id: 'drop_set',
    title: 'Drop Set Finisher',
    description: 'Add a drop set after your working sets for extra intensity',
    icon: 'layers',
  },
  {
    id: 'deload',
    title: 'Strategic Deload',
    description: 'Drop to 70-80% for a week, then come back stronger',
    icon: 'refresh',
  },
  {
    id: 'variation',
    title: 'Try a Variation',
    description: 'Switch grip, stance, tempo, or try pause reps',
    icon: 'shuffle',
  },
];

/**
 * Detect if an exercise is plateaued based on history.
 * A plateau is defined as no progress in weight or reps for 3+ weeks
 * while consistently training the exercise.
 */
export function detectPlateau(history: SetLogResponse[]): PlateauResult {
  if (history.length < 6) {
    // Need at least 6 sets of history to detect a plateau
    return {
      isPlateaued: false,
      weeksSinceProgress: 0,
      lastProgressDate: null,
      currentBest: null,
      suggestion: null,
    };
  }

  // Filter to sets with weight and reps (resistance sets)
  type ResistanceSet = SetLogResponse & { weight: number; reps: number };
  const isResistanceSet = (s: SetLogResponse): s is ResistanceSet =>
    typeof s.weight === 'number' && typeof s.reps === 'number' && !s.notes?.toLowerCase().includes('warmup');

  // Sort by date descending
  const sorted = [...history]
    .filter(isResistanceSet)
    .sort((a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime());

  if (sorted.length < 6) {
    return {
      isPlateaued: false,
      weeksSinceProgress: 0,
      lastProgressDate: null,
      currentBest: null,
      suggestion: null,
    };
  }

  // Calculate estimated 1RM for comparison (Epley formula)
  const calculateE1RM = (weight: number, reps: number): number => {
    if (reps === 1) return weight;
    return weight * (1 + reps / 30);
  };

  // Find the best e1RM
  let bestE1RM = 0;
  let bestSet: ResistanceSet | null = null;
  let lastProgressDate: string | null = null;

  // Track e1RM over time to find when progress stopped
  const e1rmByWeek: { week: string; best: number; date: string }[] = [];

  for (const set of sorted) {
    const e1rm = calculateE1RM(set.weight, set.reps);
    const weekStart = new Date(set.performedAt);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekKey = weekStart.toISOString().split('T')[0];

    // Track best per week
    const existingWeek = e1rmByWeek.find(w => w.week === weekKey);
    if (!existingWeek) {
      e1rmByWeek.push({ week: weekKey, best: e1rm, date: set.performedAt });
    } else if (e1rm > existingWeek.best) {
      existingWeek.best = e1rm;
      existingWeek.date = set.performedAt;
    }

    // Track overall best
    if (e1rm > bestE1RM) {
      bestE1RM = e1rm;
      bestSet = set;
    }
  }

  // Find when the best was achieved and count weeks since
  if (bestSet) {
    lastProgressDate = bestSet.performedAt;
  }

  // Count weeks since the best e1RM was achieved
  const now = new Date();
  const bestDate = lastProgressDate ? new Date(lastProgressDate) : now;
  const weeksSinceProgress = Math.floor(
    (now.getTime() - bestDate.getTime()) / (7 * 24 * 60 * 60 * 1000)
  );

  // Check if recent weeks show no improvement (plateau = 3+ weeks without new best)
  const isPlateaued = weeksSinceProgress >= 3;

  // Pick a random strategy for variety
  const suggestion = isPlateaued
    ? PLATEAU_STRATEGIES[Math.floor(Math.random() * PLATEAU_STRATEGIES.length)]
    : null;

  return {
    isPlateaued,
    weeksSinceProgress,
    lastProgressDate,
    currentBest: bestSet ? { weight: bestSet.weight, reps: bestSet.reps } : null,
    suggestion,
  };
}

/**
 * Get all plateau strategies.
 */
export function getPlateauStrategies(): PlateauStrategy[] {
  return PLATEAU_STRATEGIES;
}
