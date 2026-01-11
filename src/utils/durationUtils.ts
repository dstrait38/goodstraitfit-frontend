/**
 * Shared duration formatting and parsing utilities.
 * Used by CardioFields, TimedFields, and StretchFields components.
 */

export type DurationFormat = 'seconds' | 'minutes' | 'flexible';

/**
 * Format seconds to a duration string.
 * @param seconds - Number of seconds to format
 * @param format - Output format:
 *   - 'seconds': Always show as :SS (e.g., ":30")
 *   - 'minutes': Always show as M:SS or MM:SS (e.g., "5:30", "45:00")
 *   - 'flexible': Show :SS for < 60s, M:SS for >= 60s
 * @returns Formatted duration string, or empty string if null/undefined
 */
export function formatDuration(
  seconds: number | null | undefined,
  format: DurationFormat = 'flexible'
): string {
  if (seconds == null || seconds === 0) return '';

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const paddedSecs = secs.toString().padStart(2, '0');

  switch (format) {
    case 'seconds':
      return `:${paddedSecs}`;
    case 'minutes':
      return `${mins}:${paddedSecs}`;
    case 'flexible':
      return seconds < 60 ? `:${paddedSecs}` : `${mins}:${paddedSecs}`;
  }
}

/**
 * Parse a duration string to seconds.
 * Supports formats: ":SS", "M:SS", "MM:SS", or plain number.
 * @param value - Duration string to parse
 * @returns Number of seconds, or null if invalid/empty
 */
export function parseDuration(value: string): number | null {
  if (!value || !value.trim()) return null;

  const trimmed = value.trim();

  // Handle :SS format (e.g., ":30")
  if (trimmed.startsWith(':')) {
    const seconds = parseInt(trimmed.slice(1), 10);
    if (isNaN(seconds) || seconds < 0 || seconds > 59) return null;
    return seconds;
  }

  // Handle M:SS or MM:SS format (e.g., "5:30", "45:00")
  if (trimmed.includes(':')) {
    const parts = trimmed.split(':');
    if (parts.length === 2) {
      const mins = parseInt(parts[0], 10) || 0;
      const secs = parseInt(parts[1], 10) || 0;
      // Validate seconds are 0-59
      if (secs < 0 || secs > 59) return null;
      return mins * 60 + secs;
    }
    return null;
  }

  // Handle plain number as seconds (e.g., "60")
  const seconds = parseInt(trimmed, 10);
  return isNaN(seconds) ? null : seconds;
}

/**
 * Format duration in seconds to human-readable string.
 * Used for session durations (e.g., "1h 23m", "45m 30s", "30s").
 * @param seconds - Number of seconds to format
 * @returns Human-readable duration string
 */
export function formatDurationHuman(seconds: number): string {
  if (seconds <= 0) return '0s';

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  if (minutes > 0) {
    return secs > 0 ? `${minutes}m ${secs}s` : `${minutes}m`;
  }
  return `${secs}s`;
}
