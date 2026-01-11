import { useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import styles from '../../styles/Dashboard.module.css';
import type { SessionLogResponse } from '../../lib/sessionTracking';

interface GreetingProps {
  username: string;
  sessions?: SessionLogResponse[];
  todaysWorkoutName?: string | null;
  recentPR?: { exerciseName: string; weight: number; reps: number } | null;
}

/**
 * Get days since last completed workout.
 */
function getDaysSinceLastWorkout(sessions: SessionLogResponse[]): number | null {
  const completed = sessions.filter(s => s.completedAt);
  if (completed.length === 0) return null;

  const lastWorkout = completed.reduce((latest, s) => {
    const date = new Date(s.completedAt!);
    return date > latest ? date : latest;
  }, new Date(0));

  const now = new Date();
  const diffMs = now.getTime() - lastWorkout.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Generate context-aware greeting subtitle.
 */
function getContextualSubtitle(
  sessions: SessionLogResponse[],
  todaysWorkoutName: string | null | undefined,
  recentPR: { exerciseName: string; weight: number; reps: number } | null | undefined
): string {
  // Priority 1: Today's scheduled workout
  if (todaysWorkoutName) {
    return `${todaysWorkoutName} today. Let's go.`;
  }

  // Priority 2: Recent PR celebration
  if (recentPR) {
    return `Still feeling that ${recentPR.weight}×${recentPR.reps} ${recentPR.exerciseName} PR?`;
  }

  // Priority 3: Been a while since last workout
  const daysSince = getDaysSinceLastWorkout(sessions);
  if (daysSince !== null && daysSince >= 4) {
    return `It's been ${daysSince} days. Ready when you are.`;
  }

  // Priority 4: Worked out recently - encouraging
  if (daysSince !== null && daysSince <= 1) {
    return "Keep the momentum going!";
  }

  // Default
  return "Ready to crush your workout today?";
}

/**
 * Greeting component - Displays time-based personalized greeting
 * with context-aware subtitle based on workout history.
 */
export default function Greeting({
  username,
  sessions = [],
  todaysWorkoutName,
  recentPR,
}: GreetingProps) {
  const { greeting } = useTheme();

  // Use first part of username/email as display name
  const displayName = username.split('@')[0].split('.')[0];
  // Capitalize first letter
  const capitalizedName = displayName.charAt(0).toUpperCase() + displayName.slice(1);

  const subtitle = useMemo(
    () => getContextualSubtitle(sessions, todaysWorkoutName, recentPR),
    [sessions, todaysWorkoutName, recentPR]
  );

  return (
    <div className={styles.greeting}>
      <h1 className={styles.greetingText}>
        {greeting}, {capitalizedName}
      </h1>
      <p className={styles.greetingSub}>{subtitle}</p>
    </div>
  );
}
