import { useState } from 'react';
import { AlertTriangle, Plus, Layers, RefreshCw, Shuffle, ChevronRight, X } from 'lucide-react';
import { type PlateauResult, getPlateauStrategies, type PlateauStrategy } from '../lib/plateauDetection';
import styles from '../styles/PlateauBreaker.module.css';

interface PlateauBreakerProps {
  result: PlateauResult;
  exerciseName: string;
  onDismiss?: () => void;
}

const iconMap = {
  plus: Plus,
  layers: Layers,
  refresh: RefreshCw,
  shuffle: Shuffle,
};

export default function PlateauBreaker({ result, exerciseName, onDismiss }: PlateauBreakerProps) {
  const [showAllStrategies, setShowAllStrategies] = useState(false);
  const [selectedStrategy, setSelectedStrategy] = useState<PlateauStrategy | null>(result.suggestion);

  if (!result.isPlateaued) return null;

  const allStrategies = getPlateauStrategies();

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerIcon}>
          <AlertTriangle size={20} />
        </div>
        <div className={styles.headerContent}>
          <h3 className={styles.title}>Plateau Detected</h3>
          <p className={styles.subtitle}>
            No progress on {exerciseName} in {result.weeksSinceProgress} weeks
          </p>
        </div>
        {onDismiss && (
          <button onClick={onDismiss} className={styles.dismissButton} aria-label="Dismiss">
            <X size={18} />
          </button>
        )}
      </div>

      {result.currentBest && (
        <div className={styles.currentBest}>
          <span className={styles.bestLabel}>Current Best</span>
          <span className={styles.bestValue}>
            {result.currentBest.weight} lbs × {result.currentBest.reps}
          </span>
        </div>
      )}

      <div className={styles.strategies}>
        <h4 className={styles.strategiesTitle}>Try This to Break Through</h4>

        {!showAllStrategies && selectedStrategy && (
          <button
            className={styles.strategyCard}
            onClick={() => setShowAllStrategies(true)}
          >
            {(() => {
              const Icon = iconMap[selectedStrategy.icon];
              return <Icon size={20} className={styles.strategyIcon} />;
            })()}
            <div className={styles.strategyContent}>
              <span className={styles.strategyTitle}>{selectedStrategy.title}</span>
              <span className={styles.strategyDesc}>{selectedStrategy.description}</span>
            </div>
            <ChevronRight size={18} className={styles.strategyArrow} />
          </button>
        )}

        {showAllStrategies && (
          <div className={styles.strategyList}>
            {allStrategies.map((strategy) => {
              const Icon = iconMap[strategy.icon];
              const isSelected = selectedStrategy?.id === strategy.id;

              return (
                <button
                  key={strategy.id}
                  className={`${styles.strategyCard} ${isSelected ? styles.strategySelected : ''}`}
                  onClick={() => {
                    setSelectedStrategy(strategy);
                    setShowAllStrategies(false);
                  }}
                >
                  <Icon size={20} className={styles.strategyIcon} />
                  <div className={styles.strategyContent}>
                    <span className={styles.strategyTitle}>{strategy.title}</span>
                    <span className={styles.strategyDesc}>{strategy.description}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {!showAllStrategies && (
          <button
            className={styles.showMoreButton}
            onClick={() => setShowAllStrategies(true)}
          >
            See all strategies
          </button>
        )}
      </div>
    </div>
  );
}
