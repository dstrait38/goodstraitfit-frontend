import { useRef, useEffect } from 'react';
import { Check } from 'lucide-react';
import styles from '../styles/ExerciseNav.module.css';

interface ExerciseNavItem {
  id: number;
  name: string;
  setsCompleted: number;
  setsTarget?: number | null;
}

interface ExerciseNavProps {
  exercises: ExerciseNavItem[];
  activeExerciseId: number | null;
  onSelectExercise: (exerciseId: number) => void;
}

/**
 * Horizontal scrolling exercise navigation bar.
 * Shows all exercises with completion status, highlights the active one.
 */
export default function ExerciseNav({
  exercises,
  activeExerciseId,
  onSelectExercise,
}: ExerciseNavProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeButtonRef = useRef<HTMLButtonElement>(null);

  // Auto-scroll to active exercise when it changes
  useEffect(() => {
    if (activeButtonRef.current && scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const button = activeButtonRef.current;

      const containerRect = container.getBoundingClientRect();
      const buttonRect = button.getBoundingClientRect();

      // Calculate if button is outside visible area
      const isOutsideLeft = buttonRect.left < containerRect.left;
      const isOutsideRight = buttonRect.right > containerRect.right;

      if (isOutsideLeft || isOutsideRight) {
        button.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center',
        });
      }
    }
  }, [activeExerciseId]);

  if (exercises.length === 0) {
    return null;
  }

  return (
    <div className={styles.container}>
      <div ref={scrollContainerRef} className={styles.scrollContainer}>
        {exercises.map((exercise) => {
          const isActive = exercise.id === activeExerciseId;
          const isComplete = exercise.setsTarget
            ? exercise.setsCompleted >= exercise.setsTarget
            : exercise.setsCompleted > 0;
          const hasStarted = exercise.setsCompleted > 0;

          return (
            <button
              key={exercise.id}
              ref={isActive ? activeButtonRef : null}
              type="button"
              className={`${styles.exerciseButton} ${isActive ? styles.active : ''} ${isComplete ? styles.complete : ''} ${hasStarted ? styles.started : ''}`}
              onClick={() => onSelectExercise(exercise.id)}
              aria-current={isActive ? 'true' : undefined}
            >
              <span className={styles.exerciseName}>
                {getShortName(exercise.name)}
              </span>
              <span className={styles.setsInfo}>
                {isComplete ? (
                  <Check size={12} className={styles.checkIcon} />
                ) : (
                  <>
                    {exercise.setsCompleted}
                    {exercise.setsTarget && `/${exercise.setsTarget}`}
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Truncate exercise name for compact display.
 * Shows first word or first 10 characters.
 */
function getShortName(name: string): string {
  // Try to use first word if it's reasonable length
  const firstWord = name.split(' ')[0];
  if (firstWord.length <= 12) {
    return firstWord;
  }
  // Otherwise truncate
  return name.substring(0, 10) + '…';
}
