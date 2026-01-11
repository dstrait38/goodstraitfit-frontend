import { useTheme } from '../../context/ThemeContext';
import styles from './PageBackground.module.css';

interface PageBackgroundProps {
  children: React.ReactNode;
}

export function PageBackground({ children }: PageBackgroundProps) {
  const { timeOfDay } = useTheme();

  return (
    <div className={`${styles.background} ${styles[timeOfDay]}`}>
      {children}
    </div>
  );
}
