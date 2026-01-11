import { useState } from 'react';
import { createPortal } from 'react-dom';
import styles from '../styles/ReorderContextMenu.module.css';

/** Simple flat target (workout id and label) */
export interface MoveTarget {
  id: number;
  label: string;
}

/**
 * DayCopyGroup - Represents a group of workouts scheduled on a specific day.
 * Used for the day-first copy flow where users pick a day, then a workout.
 */
export interface DayCopyGroup {
  /** Day index: 0-6 for Mon-Sun, -1 for unscheduled workouts */
  dayIndex: number;
  /** Human-readable day name (e.g., "Monday", "Unscheduled") */
  dayName: string;
  /** Workouts scheduled on this day */
  workouts: { id: number; name: string; weekLabel: string }[];
}

interface ReorderContextMenuProps {
  isOpen: boolean;
  onClose: () => void;
  itemLabel: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  moveTargets?: MoveTarget[];
  /**
   * Flat list of copy targets. Use copyTargetsGrouped for day-first UX.
   * @deprecated Prefer copyTargetsGrouped for better UX
   */
  copyTargets?: MoveTarget[];
  /** Day-grouped copy targets for day-first selection flow */
  copyTargetsGrouped?: DayCopyGroup[];
  onMoveTo?: (targetId: number) => void;
  onCopyTo?: (targetId: number) => void;
  onDuplicate?: () => void;
  moveToLabel?: string;
  copyToLabel?: string;
}

export default function ReorderContextMenu({
  isOpen,
  onClose,
  itemLabel,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  moveTargets = [],
  copyTargets = [],
  copyTargetsGrouped,
  onMoveTo,
  onCopyTo,
  onDuplicate,
  moveToLabel = 'Move to...',
  copyToLabel = 'Copy to...',
}: ReorderContextMenuProps) {
  const [showMoveDropdown, setShowMoveDropdown] = useState(false);
  const [showCopyDropdown, setShowCopyDropdown] = useState(false);
  /** Currently expanded day in the grouped copy dropdown (-2 = none expanded) */
  const [expandedDay, setExpandedDay] = useState<number>(-2);

  if (!isOpen) return null;

  const handleMoveUp = () => {
    onMoveUp();
    // Keep menu open
  };

  const handleMoveDown = () => {
    onMoveDown();
    // Keep menu open
  };

  const handleMoveTo = (targetId: number) => {
    onMoveTo?.(targetId);
    setShowMoveDropdown(false);
    onClose();
  };

  const handleCopyTo = (targetId: number) => {
    onCopyTo?.(targetId);
    setShowCopyDropdown(false);
    setExpandedDay(-2);
    onClose();
  };

  /**
   * Toggles a day's expansion in the grouped dropdown.
   * Only one day can be expanded at a time.
   */
  const toggleDayExpanded = (dayIndex: number) => {
    setExpandedDay(expandedDay === dayIndex ? -2 : dayIndex);
  };

  /** Whether to use the grouped copy targets (day-first) flow */
  const useGroupedCopy = copyTargetsGrouped && copyTargetsGrouped.length > 0;

  // Use portal to render outside of any transformed containers (fixes positioning with drag-drop)
  return createPortal(
    <div className={styles.menuBackdrop} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.menu} onClick={(e) => e.stopPropagation()}>
        <div className={styles.menuHeader}>
          <span className={styles.menuTitle}>{itemLabel}</span>
          <button className={styles.closeButton} onClick={onClose} aria-label="Close menu">
            ×
          </button>
        </div>

        <div className={styles.menuContent}>
          {/* Move up/down section */}
          <div className={styles.moveSection}>
            <button
              className={styles.menuButton}
              onClick={handleMoveUp}
              disabled={!canMoveUp}
            >
              <span className={styles.icon}>↑</span>
              Move Up
            </button>
            <button
              className={styles.menuButton}
              onClick={handleMoveDown}
              disabled={!canMoveDown}
            >
              <span className={styles.icon}>↓</span>
              Move Down
            </button>
          </div>

          {/* Duplicate button */}
          {onDuplicate && (
            <button
              className={styles.menuButton}
              onClick={() => {
                onDuplicate();
                onClose();
              }}
            >
              <span className={styles.icon}>⧉</span>
              Duplicate
            </button>
          )}

          {/* Move to dropdown */}
          {moveTargets.length > 0 && onMoveTo && (
            <div className={styles.dropdownSection}>
              <button
                className={styles.dropdownTrigger}
                onClick={() => {
                  setShowMoveDropdown(!showMoveDropdown);
                  setShowCopyDropdown(false);
                }}
              >
                <span className={styles.icon}>→</span>
                {moveToLabel}
                <span className={styles.chevron}>{showMoveDropdown ? '▲' : '▼'}</span>
              </button>
              {showMoveDropdown && (
                <div className={styles.dropdown}>
                  {moveTargets.map((target) => (
                    <button
                      key={target.id}
                      className={styles.dropdownItem}
                      onClick={() => handleMoveTo(target.id)}
                    >
                      {target.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Copy to dropdown - supports both flat and day-grouped modes */}
          {((useGroupedCopy || copyTargets.length > 0) && onCopyTo) && (
            <div className={styles.dropdownSection}>
              <button
                className={styles.dropdownTrigger}
                onClick={() => {
                  setShowCopyDropdown(!showCopyDropdown);
                  setShowMoveDropdown(false);
                  setExpandedDay(-2); // Reset expanded day when closing
                }}
              >
                <span className={styles.icon}>⧉</span>
                {copyToLabel}
                <span className={styles.chevron}>{showCopyDropdown ? '▲' : '▼'}</span>
              </button>
              {showCopyDropdown && (
                <div className={styles.dropdown}>
                  {useGroupedCopy ? (
                    /* Day-grouped mode: Show days first, then workouts */
                    copyTargetsGrouped!.map((dayGroup) => (
                      <div key={dayGroup.dayIndex} className={styles.dayGroup}>
                        <button
                          className={`${styles.dayHeader} ${expandedDay === dayGroup.dayIndex ? styles.dayHeaderExpanded : ''}`}
                          onClick={() => toggleDayExpanded(dayGroup.dayIndex)}
                        >
                          <span className={styles.dayName}>{dayGroup.dayName}</span>
                          <span className={styles.workoutCount}>
                            {dayGroup.workouts.length} workout{dayGroup.workouts.length !== 1 ? 's' : ''}
                          </span>
                          <span className={styles.chevronSmall}>
                            {expandedDay === dayGroup.dayIndex ? '▼' : '▶'}
                          </span>
                        </button>
                        {expandedDay === dayGroup.dayIndex && (
                          <div className={styles.dayWorkouts}>
                            {dayGroup.workouts.map((workout) => (
                              <button
                                key={workout.id}
                                className={styles.workoutItem}
                                onClick={() => handleCopyTo(workout.id)}
                              >
                                <span className={styles.workoutName}>{workout.name}</span>
                                <span className={styles.weekLabel}>{workout.weekLabel}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    /* Flat mode: Simple list of targets (backwards compatible) */
                    copyTargets.map((target) => (
                      <button
                        key={target.id}
                        className={styles.dropdownItem}
                        onClick={() => handleCopyTo(target.id)}
                      >
                        {target.label}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
