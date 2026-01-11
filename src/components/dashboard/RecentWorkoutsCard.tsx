import { useNavigate } from 'react-router-dom';
import { Dumbbell, CheckCircle } from 'lucide-react';
import styles from '../../styles/Dashboard.module.css';

export interface RecentWorkout {
  id: number;
  name: string;
  completedAt: Date;
  durationMinutes: number;
}

interface RecentWorkoutsCardProps {
  workouts: RecentWorkout[];
}

/**
 * Format day name from date
 */
function formatDayName(date: Date): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const checkDate = new Date(date);
  checkDate.setHours(0, 0, 0, 0);

  const diffDays = Math.floor((today.getTime() - checkDate.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString('en-US', { weekday: 'long' });
}

/**
 * RecentWorkoutsCard - Shows recent completed workouts
 */
export default function RecentWorkoutsCard({ workouts }: RecentWorkoutsCardProps) {
  const navigate = useNavigate();

  // Show placeholder if no workouts
  if (workouts.length === 0) {
    return (
      <div className={styles.recentWorkoutsCard}>
        <div className={styles.recentWorkoutsHeader}>
          <h3 className={styles.recentWorkoutsTitle}>Recent Workouts</h3>
        </div>
        <div className={styles.recentWorkoutsEmpty}>
          <p>Your workout history will appear here</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.recentWorkoutsCard}>
      <div className={styles.recentWorkoutsHeader}>
        <h3 className={styles.recentWorkoutsTitle}>Recent Workouts</h3>
        <button
          className={styles.viewAllLink}
          onClick={() => navigate('/history')}
        >
          View all
        </button>
      </div>

      <div className={styles.recentWorkoutsList}>
        {workouts.slice(0, 3).map((workout) => (
          <div key={workout.id} className={styles.recentWorkoutItem}>
            <div className={styles.recentWorkoutIcon}>
              <Dumbbell size={18} />
            </div>
            <div className={styles.recentWorkoutInfo}>
              <span className={styles.recentWorkoutName}>{workout.name}</span>
              <span className={styles.recentWorkoutMeta}>
                {formatDayName(workout.completedAt)} • {workout.durationMinutes} min
              </span>
            </div>
            <div className={styles.recentWorkoutCheck}>
              <CheckCircle size={20} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
