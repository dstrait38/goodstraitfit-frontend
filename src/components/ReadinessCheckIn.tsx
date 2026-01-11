import { useState, useCallback } from 'react';
import { Moon, Brain, Activity, Zap, ChevronRight, X } from 'lucide-react';
import styles from '../styles/ReadinessCheckIn.module.css';

export interface ReadinessData {
  sleepQuality: number; // 1-5
  stressLevel: number; // 1-5
  soreness: number; // 1-5
  motivation: number; // 1-5
}

export interface ReadinessResult {
  score: number; // 0-100
  level: 'high' | 'moderate' | 'low';
  advice: string;
  data: ReadinessData;
}

interface ReadinessCheckInProps {
  onComplete: (result: ReadinessResult) => void;
  onSkip: () => void;
}

const METRICS = [
  {
    key: 'sleepQuality' as const,
    label: 'Sleep Quality',
    question: 'How well did you sleep?',
    icon: Moon,
    labels: ['Poor', 'Fair', 'Okay', 'Good', 'Great'],
    inverted: false,
  },
  {
    key: 'stressLevel' as const,
    label: 'Stress Level',
    question: 'How stressed are you feeling?',
    icon: Brain,
    labels: ['Very High', 'High', 'Moderate', 'Low', 'Very Low'],
    inverted: true, // Lower stress = higher score
  },
  {
    key: 'soreness' as const,
    label: 'Muscle Soreness',
    question: 'How sore are your muscles?',
    icon: Activity,
    labels: ['Very Sore', 'Sore', 'Moderate', 'Mild', 'None'],
    inverted: true, // Less sore = higher score
  },
  {
    key: 'motivation' as const,
    label: 'Motivation',
    question: 'How motivated are you to train?',
    icon: Zap,
    labels: ['Not at all', 'Low', 'Okay', 'High', 'Very High'],
    inverted: false,
  },
];

function calculateReadinessScore(data: ReadinessData): ReadinessResult {
  // Calculate raw score (each metric contributes 25 points max)
  // Inverted metrics: 5 becomes 1, 4 becomes 2, etc.
  const sleepScore = data.sleepQuality * 5; // 5-25
  const stressScore = (6 - data.stressLevel) * 5; // Inverted: 5-25
  const sorenessScore = (6 - data.soreness) * 5; // Inverted: 5-25
  const motivationScore = data.motivation * 5; // 5-25

  const totalScore = sleepScore + stressScore + sorenessScore + motivationScore;
  // Normalize to 0-100 (min is 20, max is 100)
  const normalizedScore = Math.round(((totalScore - 20) / 80) * 100);

  let level: 'high' | 'moderate' | 'low';
  let advice: string;

  if (normalizedScore >= 70) {
    level = 'high';
    advice = 'You\'re primed to perform. Push hard today and chase those PRs.';
  } else if (normalizedScore >= 40) {
    level = 'moderate';
    advice = 'Solid foundation. Hit your targets, but don\'t force anything extra.';
  } else {
    level = 'low';
    advice = 'Listen to your body. Consider a lighter session or focus on mobility.';
  }

  return {
    score: normalizedScore,
    level,
    advice,
    data,
  };
}

export default function ReadinessCheckIn({ onComplete, onSkip }: ReadinessCheckInProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [data, setData] = useState<ReadinessData>({
    sleepQuality: 0,
    stressLevel: 0,
    soreness: 0,
    motivation: 0,
  });
  const [showResult, setShowResult] = useState(false);
  const [result, setResult] = useState<ReadinessResult | null>(null);

  const currentMetric = METRICS[currentStep];
  const currentValue = data[currentMetric?.key] || 0;

  const handleSelect = useCallback((value: number) => {
    const newData = { ...data, [currentMetric.key]: value };
    setData(newData);

    // Auto-advance after a short delay
    setTimeout(() => {
      if (currentStep < METRICS.length - 1) {
        setCurrentStep(currentStep + 1);
      } else {
        // Calculate and show result
        const calculatedResult = calculateReadinessScore(newData);
        setResult(calculatedResult);
        setShowResult(true);
      }
    }, 200);
  }, [currentMetric, currentStep, data]);

  const handleContinue = useCallback(() => {
    if (result) {
      onComplete(result);
    }
  }, [result, onComplete]);

  if (showResult && result) {
    return (
      <div className={styles.overlay}>
        <div className={styles.modal}>
          <button onClick={onSkip} className={styles.skipButton} aria-label="Close">
            <X size={20} />
          </button>

          <div className={styles.resultContainer}>
            <div className={`${styles.scoreCircle} ${styles[result.level]}`}>
              <span className={styles.scoreValue}>{result.score}</span>
              <span className={styles.scoreLabel}>Readiness</span>
            </div>

            <h2 className={styles.resultTitle}>
              {result.level === 'high' && 'Ready to Crush It'}
              {result.level === 'moderate' && 'Good to Go'}
              {result.level === 'low' && 'Take It Easy'}
            </h2>

            <p className={styles.resultAdvice}>{result.advice}</p>

            <div className={styles.metricsBreakdown}>
              {METRICS.map((metric) => {
                const value = data[metric.key];
                const displayValue = metric.inverted ? 6 - value : value;
                return (
                  <div key={metric.key} className={styles.metricRow}>
                    <metric.icon size={16} className={styles.metricIcon} />
                    <span className={styles.metricLabel}>{metric.label}</span>
                    <div className={styles.metricDots}>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <span
                          key={i}
                          className={`${styles.dot} ${i <= displayValue ? styles.dotFilled : ''}`}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <button onClick={handleContinue} className={styles.continueButton}>
              Start Workout
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <button onClick={onSkip} className={styles.skipButton} aria-label="Skip">
          <X size={20} />
        </button>

        <div className={styles.header}>
          <div className={styles.progress}>
            {METRICS.map((_, i) => (
              <div
                key={i}
                className={`${styles.progressDot} ${i <= currentStep ? styles.progressActive : ''}`}
              />
            ))}
          </div>
          <span className={styles.stepCount}>{currentStep + 1} of {METRICS.length}</span>
        </div>

        <div className={styles.content}>
          <div className={styles.iconWrapper}>
            <currentMetric.icon size={32} />
          </div>

          <h2 className={styles.question}>{currentMetric.question}</h2>

          <div className={styles.options}>
            {currentMetric.labels.map((label, i) => {
              const value = i + 1;
              const isSelected = currentValue === value;

              return (
                <button
                  key={value}
                  onClick={() => handleSelect(value)}
                  className={`${styles.option} ${isSelected ? styles.optionSelected : ''}`}
                >
                  <span className={styles.optionNumber}>{value}</span>
                  <span className={styles.optionLabel}>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button onClick={onSkip} className={styles.skipLink}>
          Skip check-in
        </button>
      </div>
    </div>
  );
}

