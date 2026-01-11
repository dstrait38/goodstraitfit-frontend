import styles from '../../../styles/ExerciseEditor.module.css';

interface NumberInputProps {
  value: number | undefined | null;
  onChange: (value: number | undefined) => void;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
}

export default function NumberInput({
  value,
  onChange,
  placeholder = '',
  min,
  max,
  step = 1,
}: NumberInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '') {
      onChange(undefined);
    } else {
      const num = parseFloat(val);
      if (!isNaN(num)) {
        onChange(num);
      }
    }
  };

  return (
    <input
      type="number"
      className={styles.numberInput}
      value={value ?? ''}
      onChange={handleChange}
      placeholder={placeholder}
      min={min}
      max={max}
      step={step}
    />
  );
}
