import { useState, useEffect } from 'react';
import { suggestWeight, type WeightSuggestion } from '../lib/sessionTracking';

interface UseSuggestWeightOptions {
  exerciseName: string;
  targetReps: number;
  weightUnit?: 'lbs' | 'kg';
  enabled?: boolean;
}

interface UseSuggestWeightResult {
  suggestion: WeightSuggestion | null;
  loading: boolean;
  error: string | null;
  applySuggestion: () => number | null;
}

/**
 * Hook to get a smart weight suggestion for an exercise.
 * Fetches last performance and calculates an optimal weight.
 */
export function useSuggestWeight({
  exerciseName,
  targetReps,
  weightUnit = 'lbs',
  enabled = true,
}: UseSuggestWeightOptions): UseSuggestWeightResult {
  const [suggestion, setSuggestion] = useState<WeightSuggestion | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !exerciseName.trim() || targetReps <= 0) {
      setSuggestion(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    suggestWeight(exerciseName, targetReps, weightUnit)
      .then(result => {
        if (!cancelled) {
          setSuggestion(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Failed to get suggestion');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [exerciseName, targetReps, weightUnit, enabled]);

  const applySuggestion = () => {
    return suggestion?.suggestedWeight ?? null;
  };

  return { suggestion, loading, error, applySuggestion };
}

export default useSuggestWeight;
