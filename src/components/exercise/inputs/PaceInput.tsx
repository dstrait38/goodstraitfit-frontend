import styles from '../../../styles/ExerciseEditor.module.css';

interface PaceInputProps {
  value: string | undefined | null;
  onChange: (value: string | undefined) => void;
  placeholder?: string;
}

/**
 * Pace input for MM:SS format (e.g., 8:30 per mile).
 * Stores as string to preserve user formatting.
 */
export default function PaceInput({
  value,
  onChange,
  placeholder = 'MM:SS',
}: PaceInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '') {
      onChange(undefined);
    } else {
      onChange(val);
    }
  };

  return (
    <input
      type="text"
      className={styles.numberInput}
      value={value ?? ''}
      onChange={handleChange}
      placeholder={placeholder}
    />
  );
}
