import { useMemo } from 'react';
import { Flame, Trophy, TrendingUp, Zap, Target } from 'lucide-react';
import styles from '../../styles/Dashboard.module.css';
import type { SessionLogResponse } from '../../lib/sessionTracking';
import { calculateStreak } from '../../lib/achievements';

interface MotivationalNudgeProps {
  sessions: SessionLogResponse[];
}

interface Nudge {
  icon: React.ReactNode;
  message: string;
  type: 'streak' | 'weekly' | 'milestone' | 'motivation';
}

/**
 * Get workouts count for current and previous week.
 */
function getWeeklyStats(sessions: SessionLogResponse[]): { thisWeek: number; lastWeek: number } {
  const now = new Date();
  const startOfThisWeek = new Date(now);
  startOfThisWeek.setDate(now.getDate() - now.getDay());
  startOfThisWeek.setHours(0, 0, 0, 0);

  const startOfLastWeek = new Date(startOfThisWeek);
  startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);

  const completedSessions = sessions.filter(s => s.completedAt);

  const thisWeek = completedSessions.filter(s => new Date(s.startedAt) >= startOfThisWeek).length;
  const lastWeek = completedSessions.filter(s => {
    const date = new Date(s.startedAt);
    return date >= startOfLastWeek && date < startOfThisWeek;
  }).length;

  return { thisWeek, lastWeek };
}

/**
 * Get this month's workout count.
 */
function getMonthlyCount(sessions: SessionLogResponse[]): number {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  return sessions.filter(s => s.completedAt && new Date(s.startedAt) >= startOfMonth).length;
}

/**
 * Calculate a motivational nudge based on user's workout history.
 */
function calculateNudge(sessions: SessionLogResponse[]): Nudge | null {
  const completedSessions = sessions.filter(s => s.completedAt);

  if (completedSessions.length === 0) {
    return {
      icon: <Zap size={16} />,
      message: "Ready to start your fitness journey? Your first workout awaits!",
      type: 'motivation',
    };
  }

  // Check streak first (most engaging)
  const streak = calculateStreak(sessions);
  if (streak >= 2) {
    return {
      icon: <Flame size={16} />,
      message: `${streak}-week streak! Keep the momentum going.`,
      type: 'streak',
    };
  }

  // Check weekly comparison
  const { thisWeek, lastWeek } = getWeeklyStats(sessions);
  if (lastWeek > 0 && thisWeek < lastWeek) {
    const remaining = lastWeek - thisWeek;
    if (remaining === 1) {
      return {
        icon: <Target size={16} />,
        message: "1 more workout to match last week!",
        type: 'weekly',
      };
    } else if (remaining <= 3) {
      return {
        icon: <Target size={16} />,
        message: `${remaining} more workouts to match last week.`,
        type: 'weekly',
      };
    }
  }

  if (thisWeek >= lastWeek && lastWeek > 0) {
    return {
      icon: <TrendingUp size={16} />,
      message: "You're on pace to beat last week!",
      type: 'weekly',
    };
  }

  // Check monthly milestones
  const monthlyCount = getMonthlyCount(sessions);
  if (monthlyCount >= 12) {
    return {
      icon: <Trophy size={16} />,
      message: `${monthlyCount} workouts this month! Incredible consistency.`,
      type: 'milestone',
    };
  } else if (monthlyCount >= 8) {
    return {
      icon: <Trophy size={16} />,
      message: `${monthlyCount} workouts this month - great work!`,
      type: 'milestone',
    };
  }

  // Default motivational message
  const messages = [
    "Every workout counts. Let's make today great!",
    "Progress happens one session at a time.",
    "You're building something amazing.",
    "Stay consistent - results will follow.",
  ];
  const randomMessage = messages[Math.floor(Math.random() * messages.length)];

  return {
    icon: <Zap size={16} />,
    message: randomMessage,
    type: 'motivation',
  };
}

/**
 * Motivational nudge component that displays encouraging messages
 * based on the user's workout history and patterns.
 */
export default function MotivationalNudge({ sessions }: MotivationalNudgeProps) {
  const nudge = useMemo(() => calculateNudge(sessions), [sessions]);

  if (!nudge) return null;

  return (
    <div className={styles.nudgeContainer}>
      <div className={`${styles.nudgeIcon} ${styles[`nudge${nudge.type.charAt(0).toUpperCase() + nudge.type.slice(1)}`]}`}>
        {nudge.icon}
      </div>
      <span className={styles.nudgeMessage}>{nudge.message}</span>
    </div>
  );
}
