import { Check } from 'lucide-react';
import styles from '../styles/SuccessCheckmark.module.css';

interface SuccessCheckmarkProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'filled' | 'outline';
  className?: string;
}

const sizeMap = {
  sm: { container: 32, icon: 16 },
  md: { container: 48, icon: 24 },
  lg: { container: 64, icon: 32 },
};

export default function SuccessCheckmark({
  size = 'md',
  variant = 'filled',
  className = '',
}: SuccessCheckmarkProps) {
  const dimensions = sizeMap[size];

  return (
    <div
      className={`${styles.container} ${styles[variant]} ${styles[size]} ${className}`}
      style={{
        width: dimensions.container,
        height: dimensions.container,
      }}
    >
      <Check
        size={dimensions.icon}
        strokeWidth={3}
        className={styles.icon}
      />
    </div>
  );
}
