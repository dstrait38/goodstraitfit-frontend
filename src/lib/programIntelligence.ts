import type { ExerciseResponse, ProgramDetailResponse } from './programBuilder';

/**
 * Program insight/feedback item.
 */
export interface ProgramInsight {
  id: string;
  type: 'warning' | 'suggestion' | 'positive';
  category: 'balance' | 'volume' | 'recovery' | 'variety';
  title: string;
  description: string;
}

/**
 * Muscle group categories for analysis.
 */
const MUSCLE_GROUPS = {
  push: ['chest', 'shoulder', 'tricep', 'press', 'push'],
  pull: ['back', 'bicep', 'row', 'pull', 'lat', 'rear delt'],
  legs: ['quad', 'hamstring', 'glute', 'leg', 'squat', 'lunge', 'calf'],
  core: ['ab', 'core', 'oblique', 'plank'],
  arms: ['bicep', 'tricep', 'curl', 'extension'],
};

/**
 * Movement pattern categories.
 */
const MOVEMENT_PATTERNS = {
  horizontalPush: ['bench', 'push-up', 'pushup', 'chest press', 'floor press'],
  horizontalPull: ['row', 'cable row', 'dumbbell row', 'barbell row'],
  verticalPush: ['overhead', 'ohp', 'military press', 'shoulder press'],
  verticalPull: ['pull-up', 'pullup', 'chin-up', 'chinup', 'lat pulldown', 'pulldown'],
  hipHinge: ['deadlift', 'rdl', 'romanian', 'hip hinge', 'good morning'],
  squat: ['squat', 'leg press', 'hack squat'],
  lunge: ['lunge', 'split squat', 'step-up', 'step up'],
};

/**
 * Count exercises matching patterns.
 */
function countExercisesMatching(exercises: ExerciseResponse[], patterns: string[]): number {
  return exercises.filter(e => {
    const name = e.name.toLowerCase();
    return patterns.some(p => name.includes(p));
  }).length;
}

/**
 * Calculate total sets for a muscle group category.
 */
function calculateVolume(exercises: ExerciseResponse[], patterns: string[]): number {
  return exercises
    .filter(e => {
      const name = e.name.toLowerCase();
      return patterns.some(p => name.includes(p));
    })
    .reduce((sum, e) => sum + (e.resistanceFields?.sets || 1), 0);
}

/**
 * Analyze a program and return insights.
 */
export function analyzeProgramIntelligence(program: ProgramDetailResponse): ProgramInsight[] {
  const insights: ProgramInsight[] = [];

  // Collect all exercises across all weeks/sessions
  const allExercises: ExerciseResponse[] = program.weeks.flatMap(w =>
    w.sessions.flatMap(s => s.exercises || [])
  );

  if (allExercises.length === 0) {
    return [{
      id: 'empty-program',
      type: 'suggestion',
      category: 'variety',
      title: 'Add Exercises',
      description: 'Your program has no exercises yet. Start by adding your main lifts.',
    }];
  }

  // Count by muscle group
  const pushVolume = calculateVolume(allExercises, MUSCLE_GROUPS.push);
  const pullVolume = calculateVolume(allExercises, MUSCLE_GROUPS.pull);
  const legVolume = calculateVolume(allExercises, MUSCLE_GROUPS.legs);
  const armVolume = calculateVolume(allExercises, MUSCLE_GROUPS.arms);

  // Count movement patterns
  const horizontalPush = countExercisesMatching(allExercises, MOVEMENT_PATTERNS.horizontalPush);
  const horizontalPull = countExercisesMatching(allExercises, MOVEMENT_PATTERNS.horizontalPull);
  const verticalPush = countExercisesMatching(allExercises, MOVEMENT_PATTERNS.verticalPush);
  const verticalPull = countExercisesMatching(allExercises, MOVEMENT_PATTERNS.verticalPull);
  const hipHinge = countExercisesMatching(allExercises, MOVEMENT_PATTERNS.hipHinge);
  const squatPattern = countExercisesMatching(allExercises, MOVEMENT_PATTERNS.squat);

  // Check push/pull balance
  if (pushVolume > 0 && pullVolume === 0) {
    insights.push({
      id: 'no-pull',
      type: 'warning',
      category: 'balance',
      title: 'Missing Pulling Movements',
      description: 'Add horizontal and vertical pulls (rows, pulldowns) to balance your pushing work.',
    });
  } else if (pushVolume > pullVolume * 1.5 && pullVolume > 0) {
    insights.push({
      id: 'push-heavy',
      type: 'suggestion',
      category: 'balance',
      title: 'Push-Heavy Program',
      description: `Push volume (${pushVolume} sets) exceeds pull (${pullVolume} sets). Consider adding more rows or pulldowns.`,
    });
  }

  // Check horizontal pulling
  if (horizontalPush > 0 && horizontalPull === 0) {
    insights.push({
      id: 'no-rows',
      type: 'warning',
      category: 'balance',
      title: 'No Horizontal Pulling',
      description: 'You have pressing movements but no rows. Add barbell rows, cable rows, or dumbbell rows.',
    });
  }

  // Check vertical pulling
  if (verticalPush > 0 && verticalPull === 0) {
    insights.push({
      id: 'no-vertical-pull',
      type: 'suggestion',
      category: 'balance',
      title: 'No Vertical Pulling',
      description: 'Consider adding pull-ups, chin-ups, or lat pulldowns for balanced shoulder health.',
    });
  }

  // Check leg balance
  if (legVolume === 0 && (pushVolume > 0 || pullVolume > 0)) {
    insights.push({
      id: 'no-legs',
      type: 'warning',
      category: 'balance',
      title: 'No Leg Work',
      description: 'Your program has upper body work but no leg exercises. Add squats, deadlifts, or lunges.',
    });
  }

  // Check upper/lower balance
  const upperVolume = pushVolume + pullVolume;
  if (upperVolume > 0 && legVolume > upperVolume * 2) {
    insights.push({
      id: 'leg-heavy',
      type: 'suggestion',
      category: 'balance',
      title: 'Leg-Heavy Program',
      description: `Leg volume (${legVolume} sets) is much higher than upper body (${upperVolume} sets). Is this intentional?`,
    });
  }

  // Check for hip hinge
  if (squatPattern > 0 && hipHinge === 0) {
    insights.push({
      id: 'no-hinge',
      type: 'suggestion',
      category: 'variety',
      title: 'No Hip Hinge Movement',
      description: 'Consider adding deadlifts, RDLs, or good mornings for posterior chain development.',
    });
  }

  // Check arm isolation
  if (upperVolume > 10 && armVolume === 0) {
    insights.push({
      id: 'no-arms',
      type: 'suggestion',
      category: 'variety',
      title: 'No Direct Arm Work',
      description: 'Compounds hit arms, but dedicated curls and extensions can accelerate arm growth.',
    });
  }

  // Check rest day frequency
  const totalSessions = program.weeks.flatMap(w => w.sessions).length;
  const weeksCount = program.weeks.length || 1;
  const sessionsPerWeek = totalSessions / weeksCount;

  if (sessionsPerWeek >= 6) {
    insights.push({
      id: 'high-frequency',
      type: 'warning',
      category: 'recovery',
      title: 'High Training Frequency',
      description: `${sessionsPerWeek.toFixed(1)} sessions/week is demanding. Ensure adequate recovery.`,
    });
  } else if (sessionsPerWeek >= 4 && sessionsPerWeek < 6) {
    insights.push({
      id: 'good-frequency',
      type: 'positive',
      category: 'recovery',
      title: 'Good Training Frequency',
      description: `${sessionsPerWeek.toFixed(1)} sessions/week allows for both stimulus and recovery.`,
    });
  }

  // Check total volume
  const totalSets = allExercises.reduce((sum, e) => sum + (e.resistanceFields?.sets || 1), 0);
  const setsPerSession = totalSets / (totalSessions || 1);

  if (setsPerSession > 25) {
    insights.push({
      id: 'high-volume',
      type: 'suggestion',
      category: 'volume',
      title: 'High Volume Sessions',
      description: `${setsPerSession.toFixed(0)} sets/session is high. Consider splitting into more sessions.`,
    });
  }

  // Positive feedback if balanced
  if (insights.filter(i => i.type === 'warning').length === 0 && allExercises.length >= 6) {
    insights.push({
      id: 'well-balanced',
      type: 'positive',
      category: 'balance',
      title: 'Well-Balanced Program',
      description: 'Your program covers multiple movement patterns. Nice work!',
    });
  }

  return insights;
}
