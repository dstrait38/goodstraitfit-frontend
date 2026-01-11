import { useMemo } from 'react';
import { formatDuration, type GroupedProgressResponse, type ProgressDataPoint } from '../lib/sessionTracking';
import styles from '../styles/ExerciseDetail.module.css';

interface SessionHistoryListProps {
  progressData: GroupedProgressResponse | null;
  exerciseType: string;
}

interface HistorySetData {
  point: ProgressDataPoint;
  group: string;
}

/**
 * Parse reps from group key (e.g., "4x10" → 10)
 */
function getRepsFromGroup(group: string): number | null {
  const match = group.match(/\d+x(\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * Session history list showing recent sets grouped by date.
 */
export default function SessionHistoryList({ progressData, exerciseType }: SessionHistoryListProps) {
  const sessionsByDate = useMemo(() => {
    if (!progressData) return [];

    // Create entries with group info preserved
    const allEntries: HistorySetData[] = [];
    for (const [group, points] of Object.entries(progressData.groups)) {
      for (const point of points) {
        allEntries.push({ point, group });
      }
    }

    // Group by date
    const dateMap = new Map<string, HistorySetData[]>();
    for (const entry of allEntries) {
      const dateKey = new Date(entry.point.performedAt).toDateString();
      const existing = dateMap.get(dateKey) || [];
      existing.push(entry);
      dateMap.set(dateKey, existing);
    }

    // Sort dates descending and limit to 10 most recent
    return Array.from(dateMap.entries())
      .sort((a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime())
      .slice(0, 10)
      .map(([dateStr, entries]) => ({
        date: new Date(dateStr),
        entries: entries.sort((a, b) =>
          new Date(a.point.performedAt).getTime() - new Date(b.point.performedAt).getTime()
        ),
      }));
  }, [progressData]);

  if (sessionsByDate.length === 0) return null;

  return (
    <section className={styles.historySection}>
      <h2 className={styles.historyTitle}>Recent Sessions</h2>
      <div className={styles.historyList}>
        {sessionsByDate.map(({ date, entries }) => (
          <div key={date.toISOString()} className={styles.historyItem}>
            <div className={styles.historyDate}>
              {date.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
            </div>
            <div className={styles.historySets}>
              {entries.map(({ point, group }, index) => {
                const reps = getRepsFromGroup(group);
                return (
                  <span key={index} className={styles.historySet}>
                    {exerciseType === 'cardio' ? (
                      <>
                        {point.distance}{point.distanceUnit || 'mi'}
                        {point.duration && ` in ${formatDuration(point.duration)}`}
                      </>
                    ) : exerciseType === 'timed' ? (
                      <>
                        {formatDuration(point.duration || 0)}
                        {reps && ` × ${reps}`}
                      </>
                    ) : (
                      <>
                        {point.weight || 0} {point.weightUnit || 'lbs'}
                        {reps && ` × ${reps}`}
                      </>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
