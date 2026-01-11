import { useState, useEffect, useRef } from 'react';

interface UseCountUpOptions {
  duration?: number;
  decimals?: number;
  startOnMount?: boolean;
}

/**
 * Animates a number from 0 to target value with easing
 * @param target - The final number to count up to
 * @param options - Configuration options
 * @returns The current animated value
 */
export function useCountUp(
  target: number,
  options: UseCountUpOptions = {}
): number {
  const { duration = 1000, decimals = 0, startOnMount = true } = options;
  const [value, setValue] = useState(startOnMount ? 0 : target);
  const prevTarget = useRef(target);
  const currentValueRef = useRef(startOnMount ? 0 : target);

  // Keep ref in sync with state
  currentValueRef.current = value;

  useEffect(() => {
    // Skip animation if target hasn't changed and we're not starting fresh
    if (!startOnMount && prevTarget.current === target) {
      return;
    }
    prevTarget.current = target;

    // Don't animate if target is 0 or negative
    if (target <= 0) {
      setValue(target);
      return;
    }

    const startTime = performance.now();
    const startValue = currentValueRef.current;
    const diff = target - startValue;

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease-out cubic: 1 - (1 - x)^3
      const eased = 1 - Math.pow(1 - progress, 3);

      const currentValue = startValue + diff * eased;

      if (decimals > 0) {
        setValue(parseFloat(currentValue.toFixed(decimals)));
      } else {
        setValue(Math.floor(currentValue));
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        // Ensure we end exactly on target
        setValue(target);
      }
    };

    requestAnimationFrame(animate);
  }, [target, duration, decimals, startOnMount]);

  return value;
}

/**
 * Formats a number with commas for display
 */
export function formatNumber(value: number): string {
  return value.toLocaleString();
}

/**
 * Hook that counts up and returns formatted string
 */
export function useCountUpFormatted(
  target: number,
  options: UseCountUpOptions = {}
): string {
  const value = useCountUp(target, options);
  return formatNumber(value);
}

export default useCountUp;
