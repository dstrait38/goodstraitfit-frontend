import type { ReactNode } from 'react';
import styles from '../../styles/SessionEditorModal.module.css';

interface MorePanelProps {
  children: ReactNode;
}

export default function MorePanel({ children }: MorePanelProps) {
  return (
    <div className={styles.morePanel}>
      <div className={styles.moreGrid}>{children}</div>
    </div>
  );
}
