import styles from '../styles/DaySelector.module.css';

const DAYS = [
  { index: 0, short: 'M', full: 'Monday' },
  { index: 1, short: 'T', full: 'Tuesday' },
  { index: 2, short: 'W', full: 'Wednesday' },
  { index: 3, short: 'T', full: 'Thursday' },
  { index: 4, short: 'F', full: 'Friday' },
  { index: 5, short: 'S', full: 'Saturday' },
  { index: 6, short: 'S', full: 'Sunday' },
] as const;

interface DaySelectorProps {
  selectedDays: number[];
  onChange: (days: number[]) => void;
  disabled?: boolean;
}

export default function DaySelector({ selectedDays, onChange, disabled = false }: DaySelectorProps) {
  const toggleDay = (dayIndex: number) => {
    if (disabled) return;

    if (selectedDays.includes(dayIndex)) {
      onChange(selectedDays.filter(d => d !== dayIndex));
    } else {
      onChange([...selectedDays, dayIndex].sort((a, b) => a - b));
    }
  };

  return (
    <div className={styles.daySelector} role="group" aria-label="Select workout days">
      {DAYS.map(day => (
        <button
          key={day.index}
          type="button"
          className={`${styles.dayButton} ${selectedDays.includes(day.index) ? styles.selected : ''}`}
          onClick={() => toggleDay(day.index)}
          disabled={disabled}
          aria-pressed={selectedDays.includes(day.index)}
          aria-label={day.full}
          title={day.full}
        >
          {day.short}
        </button>
      ))}
    </div>
  );
}
