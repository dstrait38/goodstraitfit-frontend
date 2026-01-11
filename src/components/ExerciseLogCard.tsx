import { useMemo } from 'react';
import { Star, ThumbsUp, Minus, ThumbsDown, AlertTriangle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import styles from '../styles/ExerciseLogCard.module.css';
import type { SetLogResponse } from '../lib/sessionTracking';
import type { ExerciseResponse } from '../lib/programBuilder';
import { formatSetSummary } from '../lib/sessionTracking';

const FEELING_ICONS: Record<string, LucideIcon> = {
  excellent: Star,
  good: ThumbsUp,
  okay: Minus,
  bad: ThumbsDown,
  tooHard: AlertTriangle,
};

const FEELING_LABELS: Record<string, string> = {
  excellent: 'Excellent',
  good: 'Good',
  okay: 'Okay',
  bad: 'Bad',
  tooHard: 'Too Hard',
};

function FeelingBadge({ rating }: { rating: string }) {
  const Icon = FEELING_ICONS[rating];
  const label = FEELING_LABELS[rating] || rating;
  const className = `${styles.feeling} ${styles[`feeling${rating.charAt(0).toUpperCase() + rating.slice(1)}`]}`;

  return (
    <span className={className}>
      {Icon && <Icon size={12} className={styles.feelingIcon} />}
      {label}
    </span>
  );
}

/**
 * Format a compact summary of sets from a previous session.
 * Example: "275 × 10, 275 × 10, 275 × 8"
 */
function formatLastSessionSummary(sets: SetLogResponse[]): string {
  if (sets.length === 0) return '';

  return sets
    .map(set => {
      if (set.weight && set.reps) {
        return `${set.weight} × ${set.reps}`;
      }
      if (set.reps) {
        return `BW × ${set.reps}`;
      }
      if (set.duration) {
        const mins = Math.floor(set.duration / 60);
        const secs = set.duration % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
      }
      if (set.distance) {
        return `${set.distance} ${set.distanceUnit || 'mi'}`;
      }
      return 'done';
    })
    .join(', ');
}

interface ExerciseLogCardProps {
  exercise: ExerciseResponse;
  sets: SetLogResponse[];
  orderIndex: number;
  onLogSet: () => void;
  /** Sets from the user's most recent session for this exercise */
  lastSessionSets?: SetLogResponse[];
}

/**
 * Card displaying an exercise and its logged sets during a workout.
 * Shows exercise info, completed sets, and a button to log new sets.
 */
export default function ExerciseLogCard({
  exercise,
  sets,
  orderIndex,
  onLogSet,
  lastSessionSets,
}: ExerciseLogCardProps) {
  // Calculate target sets from exercise template
  const targetSets = useMemo(() => {
    if (exercise.resistanceFields?.sets) {
      return exercise.resistanceFields.sets;
    }
    if (exercise.timedFields?.rounds) {
      return exercise.timedFields.rounds;
    }
    return 3; // Default target
  }, [exercise]);

  const completedSets = sets.length;
  const isComplete = completedSets >= targetSets;

  // Get the exercise type badge
  const typeBadge = useMemo(() => {
    switch (exercise.exerciseType) {
      case 'cardio':
        return { label: 'Cardio', className: styles.badgeCardio };
      case 'timed':
        return { label: 'Timed', className: styles.badgeTimed };
      default:
        return { label: 'Strength', className: styles.badgeStrength };
    }
  }, [exercise.exerciseType]);

  return (
    <article className={`${styles.card} ${isComplete ? styles.cardComplete : ''}`}>
      <header className={styles.header}>
        <div className={styles.orderBadge}>{orderIndex}</div>
        <div className={styles.exerciseInfo}>
          <h3 className={styles.exerciseName}>{exercise.name}</h3>
          <div className={styles.meta}>
            <span className={`${styles.typeBadge} ${typeBadge.className}`}>
              {typeBadge.label}
            </span>
            {exercise.equipment && (
              <span className={styles.equipment}>{exercise.equipment}</span>
            )}
          </div>
        </div>
        <div className={styles.progress}>
          <span className={styles.progressText}>
            {completedSets}/{targetSets}
          </span>
          <span className={styles.progressLabel}>sets</span>
        </div>
      </header>

      {/* Target info from template */}
      {exercise.exerciseType === 'resistance' && exercise.resistanceFields && (
        <div className={styles.target}>
          <span className={styles.targetLabel}>Target:</span>
          <span className={styles.targetValue}>
            {exercise.resistanceFields.sets} × {exercise.resistanceFields.reps}
            {exercise.resistanceFields.repsMax && `-${exercise.resistanceFields.repsMax}`}
            {exercise.weight ? ` @ ${exercise.weight} ${exercise.weightUnit || 'lbs'}` : ' @ BW'}
          </span>
        </div>
      )}

      {exercise.exerciseType === 'cardio' && exercise.cardioFields && (
        <div className={styles.target}>
          <span className={styles.targetLabel}>Target:</span>
          <span className={styles.targetValue}>
            {exercise.cardioFields.distance} {exercise.cardioFields.distanceUnit || 'miles'}
            {exercise.cardioFields.targetPace && ` @ ${exercise.cardioFields.targetPace}`}
          </span>
        </div>
      )}

      {exercise.exerciseType === 'timed' && exercise.timedFields && (
        <div className={styles.target}>
          <span className={styles.targetLabel}>Target:</span>
          <span className={styles.targetValue}>
            {exercise.timedFields.rounds && `${exercise.timedFields.rounds} rounds × `}
            {formatDuration(exercise.timedFields.duration || 0)}
            {exercise.timedFields.targetReps && ` for ${exercise.timedFields.targetReps} reps`}
          </span>
        </div>
      )}

      {/* Last session hint */}
      {lastSessionSets && lastSessionSets.length > 0 && (
        <div className={styles.lastSession}>
          <span className={styles.lastSessionLabel}>Last:</span>
          <span className={styles.lastSessionValue}>
            {formatLastSessionSummary(lastSessionSets)}
          </span>
        </div>
      )}

      {/* Logged sets */}
      {sets.length > 0 && (
        <div className={styles.setsList}>
          {sets.map((set, index) => (
            <div
              key={set.id}
              className={`${styles.setItem} ${set.isPR ? styles.setItemPR : ''}`}
            >
              <span className={styles.setNumber}>{index + 1}</span>
              <span className={styles.setSummary}>{formatSetSummary(set)}</span>
              {set.feelingRating && (
                <FeelingBadge rating={set.feelingRating} />
              )}
              {set.isPR && <span className={styles.prBadge}>PR</span>}
            </div>
          ))}
        </div>
      )}

      {/* Log set button */}
      <button
        onClick={onLogSet}
        className={`${styles.logButton} ${isComplete ? styles.logButtonComplete : ''}`}
      >
        {isComplete ? '+ Add Another Set' : `+ Log Set ${completedSets + 1}`}
      </button>

      {/* Notes from template */}
      {exercise.notes && (
        <p className={styles.notes}>{exercise.notes}</p>
      )}
    </article>
  );
}

/**
 * Format duration in seconds to mm:ss.
 */
function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

