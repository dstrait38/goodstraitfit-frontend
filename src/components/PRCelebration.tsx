import { useEffect, useState, useMemo } from 'react';
import { Trophy } from 'lucide-react';
import styles from '../styles/PRCelebration.module.css';

interface PRCelebrationProps {
  exerciseName: string;
  /** How long to show the celebration (ms). Default: 3000 */
  duration?: number;
  /** Called when the celebration ends */
  onComplete: () => void;
}

interface ConfettiPiece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  rotation: number;
  color: string;
}

const CONFETTI_COLORS = [
  '#FFD700', // Gold
  '#FFA500', // Orange
  '#FF6B6B', // Coral
  '#4ECDC4', // Teal
  '#45B7D1', // Sky blue
  '#96CEB4', // Sage
  '#FFEAA7', // Light gold
  '#DDA0DD', // Plum
];

/**
 * Celebratory modal shown when user achieves a new personal record.
 * Features confetti animation and auto-dismisses after a short duration.
 */
export default function PRCelebration({
  exerciseName,
  duration = 3000,
  onComplete,
}: PRCelebrationProps) {
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);

  // Generate confetti pieces
  const confettiPieces = useMemo<ConfettiPiece[]>(() => {
    return Array.from({ length: 50 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.5,
      duration: 2 + Math.random() * 1.5,
      rotation: Math.random() * 360,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    }));
  }, []);

  useEffect(() => {
    // Trigger vibration on PR (celebratory pattern)
    if ('vibrate' in navigator) {
      navigator.vibrate([100, 50, 100, 50, 200]);
    }

    // Start exit animation before hiding
    const exitTimer = setTimeout(() => {
      setExiting(true);
    }, duration - 300);

    // Hide and call onComplete
    const hideTimer = setTimeout(() => {
      setVisible(false);
      onComplete();
    }, duration);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(hideTimer);
    };
  }, [duration, onComplete]);

  if (!visible) return null;

  return (
    <div className={`${styles.overlay} ${exiting ? styles.exiting : ''}`}>
      {/* Confetti */}
      <div className={styles.confettiContainer}>
        {confettiPieces.map((piece) => (
          <div
            key={piece.id}
            className={styles.confetti}
            style={{
              left: `${piece.left}%`,
              animationDelay: `${piece.delay}s`,
              animationDuration: `${piece.duration}s`,
              backgroundColor: piece.color,
              transform: `rotate(${piece.rotation}deg)`,
            }}
          />
        ))}
      </div>

      {/* Celebration content */}
      <div className={styles.content}>
        <div className={styles.iconContainer}>
          <div className={styles.iconGlow} />
          <Trophy size={48} className={styles.icon} />
        </div>
        <h2 className={styles.title}>New Personal Record!</h2>
        <p className={styles.exerciseName}>{exerciseName}</p>
        <p className={styles.subtitle}>Keep pushing your limits!</p>
      </div>
    </div>
  );
}
