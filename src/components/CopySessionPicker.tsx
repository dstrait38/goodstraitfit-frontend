import { useState } from 'react';
import { createPortal } from 'react-dom';
import type { WeekResponse } from '../lib/programBuilder';
import styles from '../styles/CopySessionPicker.module.css';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface CopySessionPickerProps {
  isOpen: boolean;
  onClose: () => void;
  sessionName: string;
  allWeeks: WeekResponse[];
  currentWeekId: number;
  onCopy: (targetWeekId: number, targetDayIndex: number) => void;
}

export default function CopySessionPicker({
  isOpen,
  onClose,
  sessionName,
  allWeeks,
  currentWeekId,
  onCopy,
}: CopySessionPickerProps) {
  const [selectedWeekId, setSelectedWeekId] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleDayClick = (dayIndex: number) => {
    if (selectedWeekId === null) return;
    onCopy(selectedWeekId, dayIndex);
    setSelectedWeekId(null);
    onClose();
  };

  const handleClose = () => {
    setSelectedWeekId(null);
    onClose();
  };

  return createPortal(
    <div className={styles.backdrop} onClick={(e) => e.target === e.currentTarget && handleClose()}>
      <div className={styles.picker} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <span className={styles.title}>Copy "{sessionName}"</span>
          <button className={styles.closeButton} onClick={handleClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className={styles.content}>
          {selectedWeekId === null ? (
            // Step 1: Select week
            <>
              <p className={styles.subtitle}>Select destination week</p>
              <div className={styles.weekList}>
                {allWeeks.map((week) => (
                  <button
                    key={week.id}
                    className={`${styles.weekButton} ${week.id === currentWeekId ? styles.currentWeek : ''}`}
                    onClick={() => setSelectedWeekId(week.id)}
                  >
                    {week.label}
                    {week.id === currentWeekId && <span className={styles.currentBadge}>current</span>}
                  </button>
                ))}
              </div>
            </>
          ) : (
            // Step 2: Select day
            <>
              <button className={styles.backButton} onClick={() => setSelectedWeekId(null)}>
                ← Back to weeks
              </button>
              <p className={styles.subtitle}>
                Select day in {allWeeks.find(w => w.id === selectedWeekId)?.label}
              </p>
              <div className={styles.dayGrid}>
                {DAY_LABELS.map((label, index) => (
                  <button
                    key={index}
                    className={styles.dayButton}
                    onClick={() => handleDayClick(index)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
