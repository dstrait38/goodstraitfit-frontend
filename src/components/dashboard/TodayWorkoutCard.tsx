import { useNavigate } from 'react-router-dom';
import { Clock, Dumbbell, Play } from 'lucide-react';
import type { SessionResponse, ProgramDetailResponse, WeekResponse } from '../../lib/programBuilder';
import styles from '../../styles/Dashboard.module.css';

interface TodayWorkoutCardProps {
  session: SessionResponse;
  program: ProgramDetailResponse;
  currentWeek: WeekResponse;
}

/**
 * Estimate workout duration based on exercise count and types
 * ~8 min per resistance exercise, ~5 min for others
 */
function estimateDuration(session: SessionResponse): number {
  let totalMinutes = 0;
  for (const exercise of session.exercises) {
    if (exercise.exerciseType === 'resistance') {
      totalMinutes += 8;
    } else if (exercise.exerciseType === 'cardio') {
      // Use actual duration if available
      const duration = exercise.cardioFields?.targetDuration;
      totalMinutes += duration ? Math.ceil(duration / 60) : 10;
    } else {
      totalMinutes += 5;
    }
  }
  return Math.max(totalMinutes, 10); // Minimum 10 minutes
}

/**
 * Format exercise display with sets x reps
 */
function formatSetsReps(exercise: SessionResponse['exercises'][0]): string {
  if (exercise.exerciseType === 'resistance' && exercise.resistanceFields) {
    const { sets, reps } = exercise.resistanceFields;
    if (sets && reps) {
      return `${sets} x ${reps}`;
    }
  }
  if (exercise.exerciseType === 'timed' && exercise.timedFields) {
    const { duration, rounds } = exercise.timedFields;
    if (rounds && duration) {
      const mins = Math.floor(duration / 60);
      const secs = duration % 60;
      const timeStr = mins > 0 ? `${mins}:${secs.toString().padStart(2, '0')}` : `${secs}s`;
      return `${rounds} x ${timeStr}`;
    }
    if (duration) {
      const mins = Math.floor(duration / 60);
      const secs = duration % 60;
      return mins > 0 ? `${mins}:${secs.toString().padStart(2, '0')}` : `${secs}s`;
    }
  }
  if (exercise.exerciseType === 'cardio' && exercise.cardioFields) {
    const { distance, distanceUnit } = exercise.cardioFields;
    if (distance && distanceUnit) {
      return `${distance} ${distanceUnit}`;
    }
  }
  return '';
}

/**
 * Format weight display - shows "BW" for bodyweight resistance exercises
 */
function formatWeight(exercise: SessionResponse['exercises'][0]): string | null {
  if (exercise.weight && exercise.weightUnit) {
    return `@ ${exercise.weight} ${exercise.weightUnit}`;
  }
  // Show BW for resistance exercises without weight
  if (exercise.exerciseType === 'resistance' && !exercise.weight) {
    return '@ BW';
  }
  return null;
}

/**
 * Get target muscles for an exercise (placeholder - could be enhanced with exercise library data)
 */
function getTargetMuscles(exercise: SessionResponse['exercises'][0]): string | null {
  // Check if we have equipment that hints at target muscles
  if (exercise.equipment) {
    return exercise.equipment;
  }
  // Could be enhanced to look up from exercise library
  return null;
}

/**
 * Find the week number (1-indexed) for display
 */
function getWeekNumber(program: ProgramDetailResponse, currentWeek: WeekResponse): number {
  const sortedWeeks = [...program.weeks].sort((a, b) => a.orderIndex - b.orderIndex);
  const index = sortedWeeks.findIndex(w => w.id === currentWeek.id);
  return index >= 0 ? index + 1 : 1;
}

/**
 * TodayWorkoutCard - Hero card showing today's scheduled workout
 */
export default function TodayWorkoutCard({ session, program, currentWeek }: TodayWorkoutCardProps) {
  const navigate = useNavigate();
  const estimatedMinutes = estimateDuration(session);
  const weekNumber = getWeekNumber(program, currentWeek);

  const handleStartWorkout = () => {
    const params = new URLSearchParams({
      programId: program.id.toString(),
      sessionId: session.id.toString(),
      name: session.name,
    });
    navigate(`/log?${params.toString()}`);
  };

  return (
    <div className={styles.todayCard}>
      {/* Blue gradient header */}
      <div className={styles.todayCardHeader}>
        <div className={styles.todayBadge}>
          <Clock size={14} />
          <span>TODAY</span>
        </div>
        <h2 className={styles.todaySessionName}>{session.name}</h2>
        <p className={styles.todayProgramInfo}>
          {program.name} • Week {weekNumber}
        </p>
        <div className={styles.todayMeta}>
          <span className={styles.todayMetaItem}>
            <Dumbbell size={14} />
            {session.exercises.length} exercises
          </span>
          <span className={styles.todayMetaItem}>
            <Clock size={14} />
            ~{estimatedMinutes} min
          </span>
        </div>
      </div>

      {/* Exercise list */}
      <div className={styles.todayExerciseList}>
        {session.exercises.map((exercise, index) => {
          const setsReps = formatSetsReps(exercise);
          const weight = formatWeight(exercise);
          const muscles = getTargetMuscles(exercise);

          return (
            <div key={exercise.id} className={styles.todayExerciseItem}>
              <div className={styles.exerciseNumber}>{index + 1}</div>
              <div className={styles.exerciseInfo}>
                <span className={styles.exerciseNameText}>{exercise.name}</span>
                {muscles && <span className={styles.exerciseMuscles}>{muscles}</span>}
              </div>
              <div className={styles.exerciseRightSide}>
                {setsReps && <span className={styles.exerciseSetsReps}>{setsReps}</span>}
                {weight && <span className={styles.exerciseWeight}>{weight}</span>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Start button */}
      <button className={styles.startWorkoutBtn} onClick={handleStartWorkout}>
        <Play size={18} fill="currentColor" />
        Start Workout
      </button>
    </div>
  );
}
