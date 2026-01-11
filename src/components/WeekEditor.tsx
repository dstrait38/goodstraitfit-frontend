import { useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import type { WeekResponse, UpdateExerciseRequest } from '../lib/programBuilder';
import SessionEditor from './SessionEditor';
import ReorderContextMenu, { type MoveTarget } from './ReorderContextMenu';
import styles from '../styles/WeekEditor.module.css';

interface WeekEditorProps {
  week: WeekResponse;
  weekIndex: number;
  totalWeeks: number;
  allWeeks: WeekResponse[];
  onUpdateWeek: (weekId: number, label: string) => Promise<void>;
  onDeleteWeek: (weekId: number) => Promise<void>;
  onAddSession: (weekId: number) => Promise<void>;
  onUpdateSession: (sessionId: number, name: string) => Promise<void>;
  onUpdateScheduledDays: (sessionId: number, scheduledDays: number[]) => Promise<void>;
  onDeleteSession: (sessionId: number) => Promise<void>;
  onAddExercise: (sessionId: number) => Promise<void>;
  onUpdateExercise: (exerciseId: number, data: UpdateExerciseRequest) => Promise<void>;
  onDeleteExercise: (exerciseId: number) => Promise<void>;
  // Reorder handlers
  onMoveWeekUp: (weekId: number) => Promise<void>;
  onMoveWeekDown: (weekId: number) => Promise<void>;
  onCopyWeek: (weekId: number) => Promise<void>;
  // Session reorder handlers (passed down to SessionEditor)
  onMoveSessionUp: (sessionId: number, weekId: number) => Promise<void>;
  onMoveSessionDown: (sessionId: number, weekId: number) => Promise<void>;
  onMoveSessionToWeek: (sessionId: number, sourceWeekId: number, targetWeekId: number, position: number) => Promise<void>;
  onCopySessionToWeek: (sessionId: number, targetWeekId: number) => Promise<void>;
  // Exercise reorder handlers (passed down to SessionEditor -> ExerciseEditor)
  onMoveExerciseUp: (exerciseId: number, sessionId: number) => Promise<void>;
  onMoveExerciseDown: (exerciseId: number, sessionId: number) => Promise<void>;
  onMoveExerciseToSession: (exerciseId: number, sourceSessionId: number, targetSessionId: number, position: number) => Promise<void>;
  onCopyExerciseToSession: (exerciseId: number, targetSessionId: number) => Promise<void>;
}

export default function WeekEditor({
  week,
  weekIndex,
  totalWeeks,
  allWeeks,
  onUpdateWeek,
  onDeleteWeek,
  onAddSession,
  onUpdateSession,
  onUpdateScheduledDays,
  onDeleteSession,
  onAddExercise,
  onUpdateExercise,
  onDeleteExercise,
  onMoveWeekUp,
  onMoveWeekDown,
  onCopyWeek,
  onMoveSessionUp,
  onMoveSessionDown,
  onMoveSessionToWeek,
  onCopySessionToWeek,
  onMoveExerciseUp,
  onMoveExerciseDown,
  onMoveExerciseToSession,
  onCopyExerciseToSession,
}: WeekEditorProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(week.label);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showContextMenu, setShowContextMenu] = useState(false);

  // Sync local label state when week.label changes from outside
  useEffect(() => {
    setLabel(week.label);
  }, [week.label]);

  const handleSave = async () => {
    if (label.trim() && label !== week.label) {
      await onUpdateWeek(week.id, label.trim());
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      setLabel(week.label);
      setIsEditing(false);
    }
  };

  // Get all sessions across all weeks for exercise move/copy targets
  const allSessions = allWeeks.flatMap(w =>
    (w.sessions || []).map(s => ({
      weekId: w.id,
      weekLabel: w.label,
      sessionId: s.id,
      sessionName: s.name,
      scheduledDays: s.scheduledDays || []
    }))
  );

  // Copy targets for week (copy all sessions to another week)
  const copyTargets: MoveTarget[] = allWeeks
    .filter(w => w.id !== week.id)
    .map(w => ({ id: w.id, label: w.label }));

  return (
    <div className={styles.weekCard}>
      <div className={styles.weekHeader}>
        <div className={styles.weekHeaderLeft}>
          <button
            onClick={() => setShowContextMenu(true)}
            className={styles.menuButton}
            title="Reorder options"
          >
            ⋮
          </button>
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className={styles.collapseButton}
            aria-label={isCollapsed ? 'Expand' : 'Collapse'}
          >
            {isCollapsed ? '▶' : '▼'}
          </button>
          {isEditing ? (
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              onBlur={handleSave}
              onKeyDown={handleKeyDown}
              className={styles.weekInput}
              autoFocus
            />
          ) : (
            <h2 className={styles.weekLabel} onClick={() => setIsEditing(true)}>
              {week.label}
            </h2>
          )}
        </div>
        <div className={styles.weekHeaderRight}>
          <button
            onClick={() => onAddSession(week.id)}
            className={styles.addButton}
            title="Add Session"
          >
            + Session
          </button>
          <button
            onClick={() => onDeleteWeek(week.id)}
            className={styles.deleteButton}
            title="Delete Week"
          >
            ×
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className={styles.sessionsContainer}>
          <AnimatePresence mode="popLayout">
            {week.sessions && week.sessions.length > 0 ? (
              week.sessions.map((session, sessionIndex) => (
                <SessionEditor
                  key={session.id}
                  session={session}
                  sessionIndex={sessionIndex}
                  totalSessions={week.sessions.length}
                  weekId={week.id}
                  allWeeks={allWeeks}
                  allSessions={allSessions}
                  onUpdateSession={onUpdateSession}
                  onUpdateScheduledDays={onUpdateScheduledDays}
                  onDeleteSession={onDeleteSession}
                  onAddExercise={onAddExercise}
                  onUpdateExercise={onUpdateExercise}
                  onDeleteExercise={onDeleteExercise}
                  onMoveSessionUp={onMoveSessionUp}
                  onMoveSessionDown={onMoveSessionDown}
                  onMoveSessionToWeek={onMoveSessionToWeek}
                  onCopySessionToWeek={onCopySessionToWeek}
                  onMoveExerciseUp={onMoveExerciseUp}
                  onMoveExerciseDown={onMoveExerciseDown}
                  onMoveExerciseToSession={onMoveExerciseToSession}
                  onCopyExerciseToSession={onCopyExerciseToSession}
                />
              ))
            ) : (
              <div className={styles.emptyState}>
                <p>No sessions yet. Click "+ Session" to add one.</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Week context menu */}
      <ReorderContextMenu
        isOpen={showContextMenu}
        onClose={() => setShowContextMenu(false)}
        itemLabel={week.label}
        canMoveUp={weekIndex > 0}
        canMoveDown={weekIndex < totalWeeks - 1}
        onMoveUp={() => onMoveWeekUp(week.id)}
        onMoveDown={() => onMoveWeekDown(week.id)}
        copyTargets={copyTargets}
        onCopyTo={() => onCopyWeek(week.id)}
        copyToLabel="Duplicate Week"
      />
    </div>
  );
}
