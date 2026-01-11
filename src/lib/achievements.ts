import type { SessionLogResponse } from './sessionTracking';

/**
 * Achievement definitions for workout milestones, streaks, and volume.
 */
export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: 'workout' | 'streak' | 'volume';
  threshold: number;
  icon: 'dumbbell' | 'flame' | 'trophy' | 'target' | 'star' | 'zap';
}

export interface AchievementWithProgress extends Achievement {
  current: number;
  isUnlocked: boolean;
  progress: number; // 0-100
}

/**
 * All available achievements in the app.
 */
export const ACHIEVEMENTS: Achievement[] = [
  // Workout Count Milestones
  {
    id: 'first-workout',
    title: 'First Step',
    description: 'Complete your first workout',
    category: 'workout',
    threshold: 1,
    icon: 'star',
  },
  {
    id: 'ten-workouts',
    title: 'Getting Started',
    description: 'Complete 10 workouts',
    category: 'workout',
    threshold: 10,
    icon: 'dumbbell',
  },
  {
    id: 'twentyfive-workouts',
    title: 'Building Momentum',
    description: 'Complete 25 workouts',
    category: 'workout',
    threshold: 25,
    icon: 'dumbbell',
  },
  {
    id: 'fifty-workouts',
    title: 'Dedicated',
    description: 'Complete 50 workouts',
    category: 'workout',
    threshold: 50,
    icon: 'trophy',
  },
  {
    id: 'hundred-workouts',
    title: 'Century Club',
    description: 'Complete 100 workouts',
    category: 'workout',
    threshold: 100,
    icon: 'trophy',
  },

  // Streak Milestones
  {
    id: 'two-week-streak',
    title: 'Consistency',
    description: 'Maintain a 2-week workout streak',
    category: 'streak',
    threshold: 2,
    icon: 'flame',
  },
  {
    id: 'four-week-streak',
    title: 'On Fire',
    description: 'Maintain a 4-week workout streak',
    category: 'streak',
    threshold: 4,
    icon: 'flame',
  },
  {
    id: 'eight-week-streak',
    title: 'Unstoppable',
    description: 'Maintain an 8-week workout streak',
    category: 'streak',
    threshold: 8,
    icon: 'flame',
  },
  {
    id: 'twelve-week-streak',
    title: 'Iron Will',
    description: 'Maintain a 12-week workout streak',
    category: 'streak',
    threshold: 12,
    icon: 'flame',
  },

  // Volume Milestones (in lbs)
  {
    id: 'ten-k-volume',
    title: 'Heavy Lifter',
    description: 'Lift 10,000 lbs total volume',
    category: 'volume',
    threshold: 10000,
    icon: 'target',
  },
  {
    id: 'fifty-k-volume',
    title: 'Power Player',
    description: 'Lift 50,000 lbs total volume',
    category: 'volume',
    threshold: 50000,
    icon: 'target',
  },
  {
    id: 'hundred-k-volume',
    title: 'Titan',
    description: 'Lift 100,000 lbs total volume',
    category: 'volume',
    threshold: 100000,
    icon: 'zap',
  },
  {
    id: 'five-hundred-k-volume',
    title: 'Legend',
    description: 'Lift 500,000 lbs total volume',
    category: 'volume',
    threshold: 500000,
    icon: 'zap',
  },
];

/**
 * Calculate workout streak (consecutive weeks with at least one workout).
 * @param sessions - Array of session logs
 * @returns Number of consecutive weeks with workouts
 */
export function calculateStreak(sessions: SessionLogResponse[]): number {
  const completedSessions = sessions.filter(s => s.completedAt);
  if (completedSessions.length === 0) return 0;

  // Get unique workout dates
  const workoutDates = completedSessions.map(s => new Date(s.startedAt));
  workoutDates.sort((a, b) => b.getTime() - a.getTime());

  const mostRecent = workoutDates[0];
  const now = new Date();
  const daysSinceLast = Math.floor((now.getTime() - mostRecent.getTime()) / (24 * 60 * 60 * 1000));

  // If more than 14 days since last workout, streak is broken
  if (daysSinceLast > 14) return 0;

  // Count consecutive weeks
  let streak = 1;
  let currentWeekStart = new Date(mostRecent);
  currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
  currentWeekStart.setHours(0, 0, 0, 0);

  for (let i = 1; i < 52; i++) {
    const prevWeekStart = new Date(currentWeekStart);
    prevWeekStart.setDate(prevWeekStart.getDate() - 7);
    const prevWeekEnd = new Date(currentWeekStart);
    prevWeekEnd.setMilliseconds(-1);

    const hasWorkoutInPrevWeek = workoutDates.some(
      d => d >= prevWeekStart && d < prevWeekEnd
    );

    if (hasWorkoutInPrevWeek) {
      streak++;
      currentWeekStart = prevWeekStart;
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Get workout stats from session logs.
 */
export function getWorkoutStats(sessions: SessionLogResponse[]): {
  totalWorkouts: number;
  totalVolume: number;
  streak: number;
} {
  const completedSessions = sessions.filter(s => s.completedAt);
  const totalVolume = completedSessions.reduce((sum, s) => sum + s.totalVolume, 0);
  const streak = calculateStreak(sessions);

  return {
    totalWorkouts: completedSessions.length,
    totalVolume,
    streak,
  };
}

/**
 * Calculate achievement progress for all achievements.
 */
export function calculateAchievements(sessions: SessionLogResponse[]): AchievementWithProgress[] {
  const { totalWorkouts, totalVolume, streak } = getWorkoutStats(sessions);

  return ACHIEVEMENTS.map(achievement => {
    let current: number;
    switch (achievement.category) {
      case 'workout':
        current = totalWorkouts;
        break;
      case 'streak':
        current = streak;
        break;
      case 'volume':
        current = totalVolume;
        break;
    }

    const isUnlocked = current >= achievement.threshold;
    const progress = Math.min(100, Math.round((current / achievement.threshold) * 100));

    return {
      ...achievement,
      current,
      isUnlocked,
      progress,
    };
  });
}

/**
 * Get achievements grouped by category.
 */
export function getAchievementsByCategory(achievements: AchievementWithProgress[]) {
  return {
    workout: achievements.filter(a => a.category === 'workout'),
    streak: achievements.filter(a => a.category === 'streak'),
    volume: achievements.filter(a => a.category === 'volume'),
  };
}

/**
 * Format large numbers for display.
 */
export function formatNumber(value: number): string {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}k`;
  }
  return value.toString();
}
