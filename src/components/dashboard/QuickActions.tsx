import { useNavigate } from 'react-router-dom';
import { Pencil, History, Dumbbell } from 'lucide-react';
import styles from '../../styles/Dashboard.module.css';

interface QuickActionsProps {
  programId: number;
}

/**
 * QuickActions - Three-column grid of quick action buttons
 */
export default function QuickActions({ programId }: QuickActionsProps) {
  const navigate = useNavigate();

  return (
    <div className={styles.quickActionsGrid}>
      <button
        className={`${styles.quickActionBtn} ${styles.quickActionBlue}`}
        onClick={() => navigate(`/program/${programId}/edit`)}
      >
        <div className={styles.quickActionIcon}>
          <Pencil size={24} />
        </div>
        <span className={styles.quickActionLabel}>Edit Program</span>
      </button>

      <button
        className={`${styles.quickActionBtn} ${styles.quickActionPurple}`}
        onClick={() => navigate('/history')}
      >
        <div className={styles.quickActionIcon}>
          <History size={24} />
        </div>
        <span className={styles.quickActionLabel}>Workout History</span>
      </button>

      <button
        className={`${styles.quickActionBtn} ${styles.quickActionAmber}`}
        onClick={() => navigate('/exercises')}
      >
        <div className={styles.quickActionIcon}>
          <Dumbbell size={24} />
        </div>
        <span className={styles.quickActionLabel}>Exercise Library</span>
      </button>
    </div>
  );
}
