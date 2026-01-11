import { useCallback } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import styles from '../styles/DatePickerInput.module.css';

/**
 * DatePickerInput - A date picker that opens upward, designed for use in
 * bottom-positioned UI elements where the native date picker would be cut off.
 *
 * Uses react-datepicker with popperPlacement="top-start" to ensure the calendar
 * opens above the input rather than below.
 */

interface DatePickerInputProps {
  /** Current date value in ISO format (YYYY-MM-DD) or null */
  value: string | null;
  /** Callback when date changes, receives ISO date string or null */
  onChange: (date: string | null) => void;
  /** Optional additional class name for the input */
  className?: string;
  /** Optional disabled state */
  disabled?: boolean;
}

export function DatePickerInput({
  value,
  onChange,
  className,
  disabled = false
}: DatePickerInputProps) {
  /**
   * Converts the Date object from react-datepicker to an ISO date string (YYYY-MM-DD).
   * Handles null/undefined dates by passing null to the parent.
   */
  const handleChange = useCallback((date: Date | null) => {
    if (!date) {
      onChange(null);
      return;
    }

    // Format as YYYY-MM-DD for consistency with the backend
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    onChange(`${year}-${month}-${day}`);
  }, [onChange]);

  /**
   * Parses the ISO date string to a Date object for react-datepicker.
   * Returns null if the value is null/undefined/empty.
   */
  const parseValue = useCallback((isoDate: string | null): Date | null => {
    if (!isoDate) return null;

    // Parse YYYY-MM-DD format
    const [year, month, day] = isoDate.split('-').map(Number);
    if (!year || !month || !day) return null;

    return new Date(year, month - 1, day);
  }, []);

  return (
    <DatePicker
      selected={parseValue(value)}
      onChange={handleChange}
      dateFormat="yyyy-MM-dd"
      placeholderText="Select date"
      disabled={disabled}
      className={`${styles.dateInput} ${className || ''}`}
      calendarClassName={styles.calendar}
      popperClassName={styles.popper}
      popperPlacement="top-start"
      showPopperArrow={false}
    />
  );
}
