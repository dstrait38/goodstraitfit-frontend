import type { ProgramDetailResponse, WeekResponse } from '../../lib/programBuilder';
import styles from '../../styles/Dashboard.module.css';

interface ProgramProgressCardProps {
  program: ProgramDetailResponse;
  currentWeek: WeekResponse;
}

/**
 * Calculate program progress
 */
function calculateProgress(program: ProgramDetailResponse, currentWeek: WeekResponse): {
  currentWeekNum: number;
  totalWeeks: number;
  percentComplete: number;
} {
  const sortedWeeks = [...program.weeks].sort((a, b) => a.orderIndex - b.orderIndex);
  const totalWeeks = sortedWeeks.reduce((sum, w) => sum + (w.durationWeeks || 1), 0);

  let currentWeekNum = 0;
  let weeksCompleted = 0;

  for (let i = 0; i < sortedWeeks.length; i++) {
    const week = sortedWeeks[i];
    const duration = week.durationWeeks || 1;

    if (week.id === currentWeek.id) {
      // We're in this week, count partial progress
      currentWeekNum = weeksCompleted + 1;
      break;
    }
    weeksCompleted += duration;
  }

  // If we didn't find the week, use first week
  if (currentWeekNum === 0) {
    currentWeekNum = 1;
  }

  const percentComplete = Math.round((currentWeekNum / totalWeeks) * 100);

  return { currentWeekNum, totalWeeks, percentComplete };
}

/**
 * ProgramProgressCard - Dark card showing overall program progress
 */
export default function ProgramProgressCard({ program, currentWeek }: ProgramProgressCardProps) {
  const { currentWeekNum, totalWeeks, percentComplete } = calculateProgress(program, currentWeek);

  return (
    <div className={styles.programProgressCard}>
      <span className={styles.programProgressLabel}>CURRENT PROGRAM</span>
      <h3 className={styles.programProgressName}>{program.name}</h3>

      <div className={styles.progressBarContainer}>
        <div
          className={styles.progressBarFill}
          style={{ width: `${percentComplete}%` }}
        />
      </div>

      <div className={styles.progressStats}>
        <span className={styles.progressWeekText}>
          Week <span className={styles.progressWeekNum}>{currentWeekNum}</span> of {totalWeeks}
        </span>
        <span className={styles.progressPercent}>{percentComplete}% complete</span>
      </div>
    </div>
  );
}
