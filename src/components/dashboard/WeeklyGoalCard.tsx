import { Check, Play, CheckCircle } from 'lucide-react';
import type { WeekResponse } from '../../lib/programBuilder';
import styles from '../../styles/Dashboard.module.css';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface WeeklyGoalCardProps {
  currentWeek: WeekResponse;
  todayIndex: number; // 0-6 (Mon-Sun)
  completedDays: number[]; // Array of day indices that have been completed
}

/**
 * Get the date range string for the current week
 */
function getWeekDateRange(): string {
  const today = new Date();
  // Get Monday of current week
  const dayOfWeek = today.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(today);
  monday.setDate(today.getDate() + mondayOffset);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const formatDate = (date: Date) => {
    return `${date.toLocaleDateString('en-US', { month: 'short' })} ${date.getDate()}`;
  };

  return `${formatDate(monday)} - ${sunday.getDate()}`;
}

/**
 * Get all scheduled day indices from a week's sessions
 */
function getScheduledDays(week: WeekResponse): number[] {
  const days = new Set<number>();
  for (const session of week.sessions || []) {
    for (const day of session.scheduledDays || []) {
      days.add(day);
    }
  }
  return Array.from(days).sort((a, b) => a - b);
}

/**
 * Determine the day state for display
 */
type DayState = 'completed' | 'today' | 'rest' | 'upcoming';

function getDayState(
  dayIndex: number,
  todayIndex: number,
  scheduledDays: number[],
  completedDays: number[]
): DayState {
  const isScheduled = scheduledDays.includes(dayIndex);
  const isCompleted = completedDays.includes(dayIndex);
  const isToday = dayIndex === todayIndex;
  const isPast = dayIndex < todayIndex;

  if (isCompleted) return 'completed';
  if (isToday && isScheduled) return 'today';
  if (!isScheduled) return 'rest';
  if (isPast && isScheduled) return 'completed'; // Assume past scheduled days are done
  return 'upcoming';
}

/**
 * WeeklyGoalCard - Shows weekly workout goal progress and day-by-day status
 */
export default function WeeklyGoalCard({
  currentWeek,
  todayIndex,
  completedDays,
}: WeeklyGoalCardProps) {
  const scheduledDays = getScheduledDays(currentWeek);
  const weeklyTarget = scheduledDays.length;

  // Count completed workouts (for now, assume days before today are done)
  const completedCount = completedDays.length +
    scheduledDays.filter(d => d < todayIndex && !completedDays.includes(d)).length;

  const dateRange = getWeekDateRange();
  const isOnTrack = completedCount >= scheduledDays.filter(d => d <= todayIndex).length;

  return (
    <div className={styles.weeklyGoalCard}>
      <div className={styles.weeklyGoalHeader}>
        <div>
          <h3 className={styles.weeklyGoalTitle}>This Week</h3>
          <span className={styles.weeklyGoalDateRange}>{dateRange}</span>
        </div>
        <div className={styles.goalSummary}>
          <span className={styles.goalCountText}>
            <strong>{completedCount}/{weeklyTarget}</strong>
          </span>
          {isOnTrack && (
            <span className={styles.goalStatusBadge}>
              <CheckCircle size={14} />
              On track
            </span>
          )}
        </div>
      </div>

      {/* Week progress row */}
      <div className={styles.weekProgressContainer}>
        {DAY_LABELS.map((label, dayIndex) => {
          const state = getDayState(dayIndex, todayIndex, scheduledDays, completedDays);

          return (
            <div key={dayIndex} className={styles.weekDayColumn}>
              <span className={styles.weekDayLabel}>{label}</span>
              <div className={`${styles.weekDayIndicator} ${styles[`weekDay${state.charAt(0).toUpperCase() + state.slice(1)}`]}`}>
                {state === 'completed' && <Check size={16} strokeWidth={3} />}
                {state === 'today' && <Play size={14} fill="currentColor" />}
                {state === 'rest' && <span className={styles.restText}>REST</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
