import { useState, useEffect, useCallback, useRef } from 'react';

interface UseRestTimerOptions {
  defaultDuration?: number; // in seconds
  onComplete?: () => void;
  vibrate?: boolean;
}

interface UseRestTimerReturn {
  isRunning: boolean;
  secondsRemaining: number;
  totalDuration: number;
  progress: number; // 0 to 1
  start: (duration?: number) => void;
  pause: () => void;
  resume: () => void;
  skip: () => void;
  reset: () => void;
  setDuration: (seconds: number) => void;
}

/**
 * Rest timer hook with countdown, vibration, and progress tracking.
 * Designed for use between sets during workouts.
 */
export function useRestTimer({
  defaultDuration = 90,
  onComplete,
  vibrate = true,
}: UseRestTimerOptions = {}): UseRestTimerReturn {
  const [isRunning, setIsRunning] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [totalDuration, setTotalDuration] = useState(defaultDuration);

  const onCompleteRef = useRef(onComplete);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Keep onComplete ref updated
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  // Handle timer tick
  useEffect(() => {
    if (!isRunning) return;

    intervalRef.current = setInterval(() => {
      setSecondsRemaining(prev => {
        if (prev <= 1) {
          // Timer complete
          setIsRunning(false);

          // Trigger vibration if supported and enabled
          if (vibrate && 'vibrate' in navigator) {
            // Triple pulse pattern for rest complete
            navigator.vibrate([200, 100, 200, 100, 200]);
          }

          // Call onComplete callback
          onCompleteRef.current?.();

          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, vibrate]);

  // Start the timer with optional custom duration
  const start = useCallback((duration?: number) => {
    const targetDuration = duration ?? totalDuration;
    setTotalDuration(targetDuration);
    setSecondsRemaining(targetDuration);
    setIsRunning(true);
  }, [totalDuration]);

  // Pause the timer
  const pause = useCallback(() => {
    setIsRunning(false);
  }, []);

  // Resume the timer
  const resume = useCallback(() => {
    if (secondsRemaining > 0) {
      setIsRunning(true);
    }
  }, [secondsRemaining]);

  // Skip/cancel the timer
  const skip = useCallback(() => {
    setIsRunning(false);
    setSecondsRemaining(0);
  }, []);

  // Reset to initial state
  const reset = useCallback(() => {
    setIsRunning(false);
    setSecondsRemaining(totalDuration);
  }, [totalDuration]);

  // Update default duration
  const setDuration = useCallback((seconds: number) => {
    setTotalDuration(seconds);
    if (!isRunning) {
      setSecondsRemaining(seconds);
    }
  }, [isRunning]);

  // Calculate progress (0 to 1)
  const progress = totalDuration > 0
    ? (totalDuration - secondsRemaining) / totalDuration
    : 0;

  return {
    isRunning,
    secondsRemaining,
    totalDuration,
    progress,
    start,
    pause,
    resume,
    skip,
    reset,
    setDuration,
  };
}

export default useRestTimer;
