import { useState, useMemo, useEffect } from 'react';
import type { WeekResponse } from '../lib/programBuilder';
import DayColumn from './DayColumn';
import ReorderContextMenu, { type MoveTarget } from './ReorderContextMenu';
import styles from '../styles/WeekCalendarGrid.module.css';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Parse a date string (YYYY-MM-DD) as local time, not UTC.
 * Using `new Date("2025-12-22")` creates a UTC date, which shifts to the
 * previous day in timezones west of UTC. This function parses as local time.
 */
function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Calculate the start date for a specific week based on program start date and previous weeks' durations
 */
function getWeekStartDate(programStartDate: string | null | undefined, allWeeks: WeekResponse[], weekIndex: number): Date | null {
  if (!programStartDate) return null;

  const startDate = parseLocalDate(programStartDate);

  // Add up the durations of all previous weeks
  const sortedWeeks = [...allWeeks].sort((a, b) => a.orderIndex - b.orderIndex);
  let daysToAdd = 0;

  for (let i = 0; i < weekIndex && i < sortedWeeks.length; i++) {
    daysToAdd += (sortedWeeks[i].durationWeeks || 1) * 7;
  }

  const weekStart = new Date(startDate);
  weekStart.setDate(weekStart.getDate() + daysToAdd);
  return weekStart;
}

/**
 * Format a date as "M/D" (e.g., "12/15")
 */
function formatShortDate(date: Date): string {
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

interface WeekCalendarGridProps {
  week: WeekResponse;
  weekIndex: number;
  totalWeeks: number;
  allWeeks: WeekResponse[];
  routineStartDate?: string | null;
  onUpdateWeek: (weekId: number, label: string) => Promise<void>;
  onUpdateWeekDuration: (weekId: number, durationWeeks: number) => Promise<void>;
  onDeleteWeek: (weekId: number) => Promise<void>;
  onAddWorkout: (weekId: number, dayIndex: number) => Promise<void>;
  onUpdateWorkout: (sessionId: number, name: string) => Promise<void>;
  onDeleteWorkout: (sessionId: number) => Promise<void>;
  // Week reorder handlers
  onMoveWeekUp: (weekId: number) => Promise<void>;
  onMoveWeekDown: (weekId: number) => Promise<void>;
  onCopyWeek: (weekId: number) => Promise<void>;
  // Session copy handler (takes target week and day)
  onCopySession: (sessionId: number, targetWeekId: number, targetDayIndex: number) => Promise<void>;
  // Session detail modal
  onOpenWorkoutDetail: (sessionId: number) => void;
}

export default function WeekCalendarGrid({
  week,
  weekIndex,
  totalWeeks,
  allWeeks,
  routineStartDate,
  onUpdateWeek,
  onUpdateWeekDuration,
  onDeleteWeek,
  onAddWorkout,
  onUpdateWorkout,
  onDeleteWorkout,
  onMoveWeekUp,
  onMoveWeekDown,
  onCopyWeek,
  onCopySession,
  onOpenWorkoutDetail,
}: WeekCalendarGridProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(week.label);
  const [showContextMenu, setShowContextMenu] = useState(false);

  // Sync local label state when week.label changes from outside
  useEffect(() => {
    setLabel(week.label);
  }, [week.label]);

  // Calculate dates for each day of this week
  const dayDates = useMemo(() => {
    const weekStart = getWeekStartDate(routineStartDate, allWeeks, weekIndex);
    if (!weekStart) return null;

    return DAY_LABELS.map((_, dayIndex) => {
      const date = new Date(weekStart);
      date.setDate(date.getDate() + dayIndex);
      return formatShortDate(date);
    });
  }, [routineStartDate, allWeeks, weekIndex]);

  const handleSave = async () => {
    if (label.trim() && label !== week.label) {
      await onUpdateWeek(week.id, label.trim());
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      setLabel(week.label);
      setIsEditing(false);
    }
  };

  // Group sessions by their scheduled days
  const getSessionsForDay = (dayIndex: number) => {
    return (week.sessions || []).filter(session =>
      (session.scheduledDays || []).includes(dayIndex)
    );
  };

  // Copy targets for week (other weeks)
  const copyTargets: MoveTarget[] = allWeeks
    .filter(w => w.id !== week.id)
    .map(w => ({ id: w.id, label: w.label }));

  return (
    <div className={styles.weekContainer}>
      <div className={styles.weekHeader}>
        <div className={styles.headerLeft}>
          <button
            onClick={() => setShowContextMenu(true)}
            className={styles.menuButton}
            title="Reorder options"
          >
            ⋮
          </button>
          {isEditing ? (
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              onBlur={handleSave}
              onKeyDown={handleKeyDown}
              className={styles.weekInput}
              autoFocus
            />
          ) : (
            <h2 className={styles.weekLabel} onClick={() => setIsEditing(true)}>
              {week.label}
            </h2>
          )}
        </div>
        <div className={styles.headerRight}>
          {/* Duration selector - only show when multiple weeks exist */}
          {totalWeeks > 1 && (
            <div className={styles.durationSelector}>
              <label className={styles.durationLabel}>Duration:</label>
              <select
                value={week.durationWeeks}
                onChange={(e) => onUpdateWeekDuration(week.id, parseInt(e.target.value))}
                className={styles.durationSelect}
              >
                <option value={1}>1 week</option>
                <option value={2}>2 weeks</option>
                <option value={3}>3 weeks</option>
                <option value={4}>4 weeks</option>
              </select>
            </div>
          )}
          <button
            onClick={() => onDeleteWeek(week.id)}
            className={styles.deleteButton}
            title="Delete Week"
          >
            ×
          </button>
        </div>
      </div>

      <div className={styles.calendarGrid}>
        {DAY_LABELS.map((dayLabel, dayIndex) => (
          <DayColumn
            key={dayIndex}
            dayIndex={dayIndex}
            dayLabel={dayLabel}
            dayDate={dayDates?.[dayIndex]}
            sessions={getSessionsForDay(dayIndex)}
            weekId={week.id}
            allWeeks={allWeeks}
            onAddSession={onAddWorkout}
            onUpdateSession={onUpdateWorkout}
            onDeleteSession={onDeleteWorkout}
            onCopySession={onCopySession}
            onOpenSessionDetail={onOpenWorkoutDetail}
          />
        ))}
      </div>

      {/* Week context menu */}
      <ReorderContextMenu
        isOpen={showContextMenu}
        onClose={() => setShowContextMenu(false)}
        itemLabel={week.label}
        canMoveUp={weekIndex > 0}
        canMoveDown={weekIndex < totalWeeks - 1}
        onMoveUp={() => onMoveWeekUp(week.id)}
        onMoveDown={() => onMoveWeekDown(week.id)}
        copyTargets={copyTargets}
        onCopyTo={() => onCopyWeek(week.id)}
        copyToLabel="Duplicate Week"
      />
    </div>
  );
}
