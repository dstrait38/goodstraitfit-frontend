import styles from '../styles/SessionConditionsDisplay.module.css';
import type { SessionConditions } from '../lib/sessionTracking';

interface SessionConditionsDisplayProps {
  conditions: SessionConditions;
  compact?: boolean;
}

/**
 * Displays session conditions (sleep, stress, energy, fasted) in a visual format.
 * Used in session history cards and session detail views.
 */
export default function SessionConditionsDisplay({
  conditions,
  compact = false,
}: SessionConditionsDisplayProps) {
  const { sleepHours, stressLevel, energyLevel, fasted } = conditions;

  // Check if any conditions are set
  const hasConditions = sleepHours !== undefined ||
                        stressLevel !== undefined ||
                        energyLevel !== undefined ||
                        fasted === true;

  if (!hasConditions) {
    return null;
  }

  // Get color class based on value (for stress and energy levels)
  const getStressColor = (level: number): string => {
    if (level <= 3) return styles.levelLow;
    if (level <= 6) return styles.levelMedium;
    return styles.levelHigh;
  };

  const getEnergyColor = (level: number): string => {
    if (level >= 7) return styles.levelHigh;
    if (level >= 4) return styles.levelMedium;
    return styles.levelLow;
  };

  const getSleepColor = (hours: number): string => {
    if (hours >= 7) return styles.levelHigh;
    if (hours >= 5) return styles.levelMedium;
    return styles.levelLow;
  };

  if (compact) {
    return (
      <div className={styles.compactContainer}>
        {sleepHours !== undefined && (
          <span className={`${styles.compactItem} ${getSleepColor(sleepHours)}`} title={`Sleep: ${sleepHours}h`}>
            {sleepHours}h
          </span>
        )}
        {energyLevel !== undefined && (
          <span className={`${styles.compactItem} ${getEnergyColor(energyLevel)}`} title={`Energy: ${energyLevel}/10`}>
            E{energyLevel}
          </span>
        )}
        {stressLevel !== undefined && (
          <span className={`${styles.compactItem} ${getStressColor(stressLevel)}`} title={`Stress: ${stressLevel}/10`}>
            S{stressLevel}
          </span>
        )}
        {fasted && (
          <span className={styles.fastedBadge} title="Fasted session">
            F
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h4 className={styles.title}>Session Conditions</h4>
      <div className={styles.grid}>
        {sleepHours !== undefined && (
          <div className={styles.item}>
            <div className={styles.iconWrapper}>
              <span className={styles.icon}>🌙</span>
            </div>
            <div className={styles.itemContent}>
              <span className={styles.label}>Sleep</span>
              <span className={`${styles.value} ${getSleepColor(sleepHours)}`}>
                {sleepHours} hours
              </span>
            </div>
          </div>
        )}

        {energyLevel !== undefined && (
          <div className={styles.item}>
            <div className={styles.iconWrapper}>
              <span className={styles.icon}>⚡</span>
            </div>
            <div className={styles.itemContent}>
              <span className={styles.label}>Energy</span>
              <span className={`${styles.value} ${getEnergyColor(energyLevel)}`}>
                {energyLevel}/10
              </span>
            </div>
          </div>
        )}

        {stressLevel !== undefined && (
          <div className={styles.item}>
            <div className={styles.iconWrapper}>
              <span className={styles.icon}>😤</span>
            </div>
            <div className={styles.itemContent}>
              <span className={styles.label}>Stress</span>
              <span className={`${styles.value} ${getStressColor(stressLevel)}`}>
                {stressLevel}/10
              </span>
            </div>
          </div>
        )}

        {fasted && (
          <div className={styles.item}>
            <div className={styles.iconWrapper}>
              <span className={styles.icon}>🍽️</span>
            </div>
            <div className={styles.itemContent}>
              <span className={styles.label}>Nutrition</span>
              <span className={styles.value}>Fasted</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
