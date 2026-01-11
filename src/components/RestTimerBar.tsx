import { SkipForward, Pause, Play } from 'lucide-react';
import styles from '../styles/RestTimerBar.module.css';

interface RestTimerBarProps {
  isRunning: boolean;
  secondsRemaining: number;
  progress: number;
  onPause: () => void;
  onResume: () => void;
  onSkip: () => void;
  onAdjust?: (seconds: number) => void;
}

/**
 * Visual rest timer bar with countdown and controls.
 * Shows a progress bar that fills as rest time passes.
 */
export default function RestTimerBar({
  isRunning,
  secondsRemaining,
  progress,
  onPause,
  onResume,
  onSkip,
  onAdjust,
}: RestTimerBarProps) {
  // Format time as M:SS
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Quick adjust buttons: +30s, -30s
  const handleAdd30 = () => onAdjust?.(30);
  const handleSubtract30 = () => onAdjust?.(-30);

  // Determine color based on remaining time
  const getProgressColor = (): string => {
    if (secondsRemaining <= 10) return 'var(--brand-success)'; // Green - almost done
    if (secondsRemaining <= 30) return 'var(--brand-warning)'; // Yellow - getting close
    return 'var(--brand-blue)'; // Blue - still resting
  };

  if (!isRunning && secondsRemaining === 0) {
    return null; // Don't show when timer is inactive
  }

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <div className={styles.label}>REST</div>

        <div className={styles.timerDisplay}>
          <span className={styles.time}>{formatTime(secondsRemaining)}</span>
        </div>

        <div className={styles.controls}>
          {onAdjust && (
            <button
              type="button"
              className={styles.adjustButton}
              onClick={handleSubtract30}
              disabled={secondsRemaining < 30}
              aria-label="Subtract 30 seconds"
            >
              -30s
            </button>
          )}

          <button
            type="button"
            className={styles.controlButton}
            onClick={isRunning ? onPause : onResume}
            aria-label={isRunning ? 'Pause timer' : 'Resume timer'}
          >
            {isRunning ? <Pause size={18} /> : <Play size={18} />}
          </button>

          <button
            type="button"
            className={styles.skipButton}
            onClick={onSkip}
            aria-label="Skip rest timer"
          >
            <SkipForward size={18} />
            <span>Skip</span>
          </button>

          {onAdjust && (
            <button
              type="button"
              className={styles.adjustButton}
              onClick={handleAdd30}
              aria-label="Add 30 seconds"
            >
              +30s
            </button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className={styles.progressTrack}>
        <div
          className={styles.progressFill}
          style={{
            width: `${progress * 100}%`,
            backgroundColor: getProgressColor(),
          }}
        />
      </div>
    </div>
  );
}
