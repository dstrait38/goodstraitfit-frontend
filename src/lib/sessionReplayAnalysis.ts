import type { SetLogResponse, SessionLogResponse } from './sessionTracking';

/**
 * Timeline event for session replay visualization.
 */
export interface TimelineEvent {
  id: string;
  type: 'exercise_start' | 'set' | 'rest' | 'exercise_end';
  timestamp: Date;
  exerciseName?: string;
  setNumber?: number;
  duration?: number; // seconds
  rpe?: number;
  weight?: number;
  reps?: number;
  isPR?: boolean;
}

/**
 * Exercise block in the timeline.
 */
export interface ExerciseBlock {
  exerciseName: string;
  startTime: Date;
  endTime: Date;
  duration: number; // seconds
  sets: SetLogResponse[];
  avgRPE: number | null;
  totalVolume: number;
  order: number;
}

/**
 * RPE trend data point.
 */
export interface RPETrendPoint {
  exerciseIndex: number;
  exerciseName: string;
  avgRPE: number;
  setCount: number;
}

/**
 * Session replay analysis result.
 */
export interface SessionReplayData {
  timeline: TimelineEvent[];
  exerciseBlocks: ExerciseBlock[];
  rpeTrend: RPETrendPoint[];
  restPeriods: RestPeriod[];
  insights: SessionInsight[];
  totalActiveTime: number;
  totalRestTime: number;
}

/**
 * Rest period between exercises.
 */
export interface RestPeriod {
  afterExercise: string;
  beforeExercise: string;
  duration: number; // seconds
  position: number; // 0-based index
}

/**
 * Session insight/observation.
 */
export interface SessionInsight {
  id: string;
  type: 'fatigue' | 'performance' | 'pacing' | 'intensity';
  message: string;
  severity: 'info' | 'warning' | 'positive';
}

/**
 * Analyze a session and generate replay data.
 */
export function analyzeSessionReplay(session: SessionLogResponse): SessionReplayData {
  const sets = session.sets || [];
  if (sets.length === 0) {
    return {
      timeline: [],
      exerciseBlocks: [],
      rpeTrend: [],
      restPeriods: [],
      insights: [],
      totalActiveTime: 0,
      totalRestTime: 0,
    };
  }

  // Sort sets by performedAt
  const sortedSets = [...sets].sort((a, b) =>
    new Date(a.performedAt).getTime() - new Date(b.performedAt).getTime()
  );

  // Build exercise blocks
  const exerciseBlocks = buildExerciseBlocks(sortedSets);

  // Build timeline events
  const timeline = buildTimeline(exerciseBlocks);

  // Calculate rest periods
  const restPeriods = calculateRestPeriods(exerciseBlocks);

  // Build RPE trend
  const rpeTrend = buildRPETrend(exerciseBlocks);

  // Generate insights
  const insights = generateInsights(exerciseBlocks, rpeTrend, restPeriods);

  // Calculate totals
  const totalActiveTime = exerciseBlocks.reduce((sum, b) => sum + b.duration, 0);
  const totalRestTime = restPeriods.reduce((sum, r) => sum + r.duration, 0);

  return {
    timeline,
    exerciseBlocks,
    rpeTrend,
    restPeriods,
    insights,
    totalActiveTime,
    totalRestTime,
  };
}

/**
 * Build exercise blocks from sorted sets.
 */
function buildExerciseBlocks(sets: SetLogResponse[]): ExerciseBlock[] {
  const blocks: ExerciseBlock[] = [];
  const exerciseOrder: string[] = [];

  for (const set of sets) {
    if (!exerciseOrder.includes(set.exerciseName)) {
      exerciseOrder.push(set.exerciseName);
    }
  }

  for (let i = 0; i < exerciseOrder.length; i++) {
    const exerciseName = exerciseOrder[i];
    const exerciseSets = sets.filter(s => s.exerciseName === exerciseName);

    if (exerciseSets.length === 0) continue;

    const timestamps = exerciseSets.map(s => new Date(s.performedAt).getTime());
    const startTime = new Date(Math.min(...timestamps));
    const endTime = new Date(Math.max(...timestamps));

    // Estimate end time as last set time + 60 seconds (average set duration)
    const adjustedEndTime = new Date(endTime.getTime() + 60000);
    const duration = Math.max(0, (adjustedEndTime.getTime() - startTime.getTime()) / 1000);

    const rpes = exerciseSets.map(s => s.rpe).filter((r): r is number => r !== undefined);
    const avgRPE = rpes.length > 0 ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null;

    const totalVolume = exerciseSets.reduce((sum, s) => {
      if (s.weight && s.reps) {
        return sum + (s.weight * s.reps);
      }
      return sum;
    }, 0);

    blocks.push({
      exerciseName,
      startTime,
      endTime: adjustedEndTime,
      duration,
      sets: exerciseSets,
      avgRPE,
      totalVolume,
      order: i,
    });
  }

  return blocks;
}

/**
 * Build timeline events from exercise blocks.
 */
function buildTimeline(blocks: ExerciseBlock[]): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  let eventId = 0;

  for (const block of blocks) {
    // Exercise start
    events.push({
      id: `event-${eventId++}`,
      type: 'exercise_start',
      timestamp: block.startTime,
      exerciseName: block.exerciseName,
    });

    // Individual sets
    for (const set of block.sets) {
      events.push({
        id: `event-${eventId++}`,
        type: 'set',
        timestamp: new Date(set.performedAt),
        exerciseName: set.exerciseName,
        setNumber: set.setNumber,
        rpe: set.rpe,
        weight: set.weight,
        reps: set.reps,
        isPR: set.isPR,
      });
    }

    // Exercise end
    events.push({
      id: `event-${eventId++}`,
      type: 'exercise_end',
      timestamp: block.endTime,
      exerciseName: block.exerciseName,
      duration: block.duration,
    });
  }

  return events.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

/**
 * Calculate rest periods between exercises.
 */
function calculateRestPeriods(blocks: ExerciseBlock[]): RestPeriod[] {
  const restPeriods: RestPeriod[] = [];

  for (let i = 0; i < blocks.length - 1; i++) {
    const current = blocks[i];
    const next = blocks[i + 1];

    const restDuration = (next.startTime.getTime() - current.endTime.getTime()) / 1000;

    // Only include significant rest periods (> 30 seconds)
    if (restDuration > 30) {
      restPeriods.push({
        afterExercise: current.exerciseName,
        beforeExercise: next.exerciseName,
        duration: Math.round(restDuration),
        position: i,
      });
    }
  }

  return restPeriods;
}

/**
 * Build RPE trend across exercises.
 */
function buildRPETrend(blocks: ExerciseBlock[]): RPETrendPoint[] {
  return blocks
    .filter(b => b.avgRPE !== null)
    .map((b, index) => ({
      exerciseIndex: index,
      exerciseName: b.exerciseName,
      avgRPE: b.avgRPE!,
      setCount: b.sets.length,
    }));
}

/**
 * Generate insights about the session.
 */
function generateInsights(
  blocks: ExerciseBlock[],
  rpeTrend: RPETrendPoint[],
  restPeriods: RestPeriod[]
): SessionInsight[] {
  const insights: SessionInsight[] = [];

  // Check for fatigue accumulation (rising RPE)
  if (rpeTrend.length >= 3) {
    const firstHalf = rpeTrend.slice(0, Math.floor(rpeTrend.length / 2));
    const secondHalf = rpeTrend.slice(Math.floor(rpeTrend.length / 2));

    const avgFirst = firstHalf.reduce((sum, p) => sum + p.avgRPE, 0) / firstHalf.length;
    const avgSecond = secondHalf.reduce((sum, p) => sum + p.avgRPE, 0) / secondHalf.length;

    if (avgSecond - avgFirst >= 1.5) {
      const crossoverIndex = Math.floor(rpeTrend.length / 2);
      const crossoverExercise = rpeTrend[crossoverIndex]?.exerciseName || 'midway';

      insights.push({
        id: 'fatigue-accumulation',
        type: 'fatigue',
        message: `RPE increased significantly after ${crossoverExercise}. Fatigue may be accumulating.`,
        severity: 'warning',
      });
    }
  }

  // Check for consistent high intensity
  if (rpeTrend.length >= 2) {
    const avgRPE = rpeTrend.reduce((sum, p) => sum + p.avgRPE, 0) / rpeTrend.length;
    if (avgRPE >= 8.5) {
      insights.push({
        id: 'high-intensity',
        type: 'intensity',
        message: `High average intensity (RPE ${avgRPE.toFixed(1)}). Great effort, but ensure adequate recovery.`,
        severity: 'info',
      });
    } else if (avgRPE <= 6 && avgRPE > 0) {
      insights.push({
        id: 'low-intensity',
        type: 'intensity',
        message: `Lower intensity session (RPE ${avgRPE.toFixed(1)}). Good for recovery or deload.`,
        severity: 'positive',
      });
    }
  }

  // Check for long rest periods
  const longRests = restPeriods.filter(r => r.duration > 300); // > 5 minutes
  if (longRests.length > 0) {
    insights.push({
      id: 'long-rests',
      type: 'pacing',
      message: `${longRests.length} rest period${longRests.length > 1 ? 's' : ''} over 5 minutes. Consider tighter pacing if time-constrained.`,
      severity: 'info',
    });
  }

  // Check for PR session
  const totalPRs = blocks.reduce((sum, b) =>
    sum + b.sets.filter(s => s.isPR).length, 0
  );
  if (totalPRs > 0) {
    insights.push({
      id: 'pr-session',
      type: 'performance',
      message: `${totalPRs} personal record${totalPRs > 1 ? 's' : ''} set this session. Strong work!`,
      severity: 'positive',
    });
  }

  // Check for well-paced session
  if (rpeTrend.length >= 3 && insights.filter(i => i.severity === 'warning').length === 0) {
    const rpeVariance = calculateVariance(rpeTrend.map(p => p.avgRPE));
    if (rpeVariance < 1) {
      insights.push({
        id: 'consistent-pacing',
        type: 'pacing',
        message: 'Consistent intensity throughout the session. Well-paced workout!',
        severity: 'positive',
      });
    }
  }

  return insights;
}

/**
 * Calculate variance of an array of numbers.
 */
function calculateVariance(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
  return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Format seconds to mm:ss or h:mm:ss.
 */
export function formatTimeMinSec(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
