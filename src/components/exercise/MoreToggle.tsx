import { ChevronDown, ChevronUp } from 'lucide-react';
import styles from '../../styles/SessionEditorModal.module.css';

interface MoreToggleProps {
  expanded: boolean;
  onToggle: () => void;
  hint?: string;
}

export default function MoreToggle({ expanded, onToggle, hint }: MoreToggleProps) {
  const Icon = expanded ? ChevronUp : ChevronDown;

  return (
    <button type="button" className={styles.moreToggle} onClick={onToggle}>
      {expanded ? 'Less options' : 'More options'}
      {!expanded && hint && (
        <span className={styles.moreToggleHint}>{hint}</span>
      )}
      <Icon size={16} />
    </button>
  );
}
