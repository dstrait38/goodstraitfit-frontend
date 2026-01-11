import { useState, useEffect } from 'react';
import type { SessionResponse, WeekResponse } from '../lib/programBuilder';
import ReorderContextMenu, { type MoveTarget } from './ReorderContextMenu';
import { getExerciseTypeIcon } from '../utils/exerciseIcons';
import styles from '../styles/SessionCard.module.css';

interface SessionCardProps {
  session: SessionResponse;
  sessionIndex: number;
  totalSessions: number;
  weekId: number;
  allWeeks: WeekResponse[];
  onUpdateSession: (sessionId: number, name: string) => Promise<void>;
  onDeleteSession: (sessionId: number) => Promise<void>;
  onMoveSessionUp: (sessionId: number, weekId: number) => Promise<void>;
  onMoveSessionDown: (sessionId: number, weekId: number) => Promise<void>;
  onMoveSessionToWeek: (sessionId: number, sourceWeekId: number, targetWeekId: number, position: number) => Promise<void>;
  onCopySessionToWeek: (sessionId: number, targetWeekId: number) => Promise<void>;
  onOpenSessionDetail: (sessionId: number) => void;
}

function TypeIcon({ type }: { type: string }) {
  const Icon = getExerciseTypeIcon(type);
  if (!Icon) return <span className={styles.typeIconFallback}>•</span>;
  return <Icon size={12} className={styles.typeIconSvg} />;
}

export default function SessionCard({
  session,
  sessionIndex,
  totalSessions,
  weekId,
  allWeeks,
  onUpdateSession,
  onDeleteSession,
  onMoveSessionUp,
  onMoveSessionDown,
  onMoveSessionToWeek,
  onCopySessionToWeek,
  onOpenSessionDetail,
}: SessionCardProps) {
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [name, setName] = useState(session.name);

  // Sync local name state when session.name changes from outside (e.g., modal edit)
  useEffect(() => {
    setName(session.name);
  }, [session.name]);

  const exercises = session.exercises || [];
  const exerciseCount = exercises.length;

  // Get unique exercise types for type indicators
  const exerciseTypes = [...new Set(exercises.map(e => e.exerciseType))];

  const handleSaveName = async () => {
    if (name.trim() && name !== session.name) {
      await onUpdateSession(session.id, name.trim());
    }
    setIsEditingName(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveName();
    } else if (e.key === 'Escape') {
      setName(session.name);
      setIsEditingName(false);
    }
  };

  // Move targets: other weeks
  const moveTargets: MoveTarget[] = allWeeks
    .filter(w => w.id !== weekId)
    .map(w => ({ id: w.id, label: w.label }));

  // Copy targets: all weeks
  const copyTargets: MoveTarget[] = allWeeks.map(w => ({
    id: w.id,
    label: w.label
  }));

  return (
    <div className={styles.sessionCard}>
      <div className={styles.cardHeader}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowContextMenu(true);
          }}
          className={styles.menuButton}
          title="Reorder options"
        >
          ⋮
        </button>
        {isEditingName ? (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={handleSaveName}
            onKeyDown={handleKeyDown}
            className={styles.nameInput}
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span
            className={styles.sessionName}
            onClick={(e) => {
              e.stopPropagation();
              setIsEditingName(true);
            }}
            title="Click to edit name"
          >
            {session.name}
          </span>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDeleteSession(session.id);
          }}
          className={styles.deleteButton}
          title="Delete Session"
        >
          ×
        </button>
      </div>

      <div
        className={styles.cardContent}
        onClick={() => onOpenSessionDetail(session.id)}
      >
        {exerciseCount > 0 ? (
          <>
            <div className={styles.exerciseTypes}>
              {exerciseTypes.map((type, i) => (
                <span key={i} className={styles.typeIcon} title={type}>
                  <TypeIcon type={type} />
                </span>
              ))}
            </div>
            <div className={styles.exerciseCount}>
              {exerciseCount} exercise{exerciseCount !== 1 ? 's' : ''}
            </div>
            <div className={styles.exercisePreview}>
              {exercises.map((ex) => (
                <div key={ex.id} className={styles.exerciseName}>
                  {ex.name}
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className={styles.emptyState}>
            Click to add exercises
          </div>
        )}
      </div>

      {/* Session context menu */}
      <ReorderContextMenu
        isOpen={showContextMenu}
        onClose={() => setShowContextMenu(false)}
        itemLabel={session.name}
        canMoveUp={sessionIndex > 0}
        canMoveDown={sessionIndex < totalSessions - 1}
        onMoveUp={() => onMoveSessionUp(session.id, weekId)}
        onMoveDown={() => onMoveSessionDown(session.id, weekId)}
        moveTargets={moveTargets}
        copyTargets={copyTargets}
        onMoveTo={(targetWeekId) => onMoveSessionToWeek(session.id, weekId, targetWeekId, 0)}
        onCopyTo={(targetWeekId) => onCopySessionToWeek(session.id, targetWeekId)}
        moveToLabel="Move to week..."
        copyToLabel="Copy to week..."
      />
    </div>
  );
}
