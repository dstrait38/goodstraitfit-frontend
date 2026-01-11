import styles from '../../styles/ExerciseFields.module.css';

interface AdvancedToggleProps {
  showAdvanced: boolean;
  onToggle: () => void;
}

export default function AdvancedToggle({
  showAdvanced,
  onToggle,
}: AdvancedToggleProps) {
  return (
    <button
      type="button"
      className={styles.advancedToggle}
      onClick={onToggle}
    >
      <span className={styles.advancedToggleText}>Get specific</span>
      <svg
        className={`${styles.advancedToggleArrow} ${
          showAdvanced ? styles.advancedToggleArrowExpanded : ''
        }`}
        width="12"
        height="8"
        viewBox="0 0 12 8"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M1 1.5L6 6.5L11 1.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
