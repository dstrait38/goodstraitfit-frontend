import { useState, useEffect } from 'react';
import styles from '../../../styles/ExerciseEditor.module.css';

interface DurationInputProps {
  value: number | undefined | null; // seconds
  onChange: (value: number | undefined) => void;
  placeholder?: string;
}

/**
 * Duration input that displays MM:SS or :SS format.
 * Stores value in seconds internally.
 */
export default function DurationInput({
  value,
  onChange,
  placeholder = 'MM:SS',
}: DurationInputProps) {
  const [display, setDisplay] = useState('');

  // Convert seconds to display format
  useEffect(() => {
    if (value === undefined || value === null) {
      setDisplay('');
    } else {
      const mins = Math.floor(value / 60);
      const secs = value % 60;
      if (mins === 0) {
        setDisplay(`:${secs.toString().padStart(2, '0')}`);
      } else {
        setDisplay(`${mins}:${secs.toString().padStart(2, '0')}`);
      }
    }
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    setDisplay(input);
  };

  const handleBlur = () => {
    if (display === '') {
      onChange(undefined);
      return;
    }

    // Parse MM:SS or :SS or just a number
    const parts = display.split(':');
    let seconds = 0;

    if (parts.length === 2) {
      const mins = parseInt(parts[0], 10) || 0;
      const secs = parseInt(parts[1], 10) || 0;
      seconds = mins * 60 + secs;
    } else if (parts.length === 1) {
      // Just a number - treat as seconds
      seconds = parseInt(parts[0], 10) || 0;
    }

    if (seconds > 0) {
      onChange(seconds);
    } else {
      onChange(undefined);
    }
  };

  return (
    <input
      type="text"
      className={styles.numberInput}
      value={display}
      onChange={handleChange}
      onBlur={handleBlur}
      placeholder={placeholder}
    />
  );
}
