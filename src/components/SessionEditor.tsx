import { useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import type { SessionResponse, WeekResponse, UpdateExerciseRequest } from '../lib/programBuilder';
import ExerciseEditor, { type SessionInfo } from './ExerciseEditor';
import DaySelector from './DaySelector';
import ReorderContextMenu, { type MoveTarget } from './ReorderContextMenu';
import styles from '../styles/SessionEditor.module.css';

interface SessionEditorProps {
  session: SessionResponse;
  sessionIndex: number;
  totalSessions: number;
  weekId: number;
  allWeeks: WeekResponse[];
  allSessions: SessionInfo[];
  onUpdateSession: (sessionId: number, name: string) => Promise<void>;
  onUpdateScheduledDays: (sessionId: number, scheduledDays: number[]) => Promise<void>;
  onDeleteSession: (sessionId: number) => Promise<void>;
  onAddExercise: (sessionId: number) => Promise<void>;
  onUpdateExercise: (exerciseId: number, data: UpdateExerciseRequest) => Promise<void>;
  onDeleteExercise: (exerciseId: number) => Promise<void>;
  // Session reorder handlers
  onMoveSessionUp: (sessionId: number, weekId: number) => Promise<void>;
  onMoveSessionDown: (sessionId: number, weekId: number) => Promise<void>;
  onMoveSessionToWeek: (sessionId: number, sourceWeekId: number, targetWeekId: number, position: number) => Promise<void>;
  onCopySessionToWeek: (sessionId: number, targetWeekId: number) => Promise<void>;
  // Exercise reorder handlers
  onMoveExerciseUp: (exerciseId: number, sessionId: number) => Promise<void>;
  onMoveExerciseDown: (exerciseId: number, sessionId: number) => Promise<void>;
  onMoveExerciseToSession: (exerciseId: number, sourceSessionId: number, targetSessionId: number, position: number) => Promise<void>;
  onCopyExerciseToSession: (exerciseId: number, targetSessionId: number) => Promise<void>;
}

export default function SessionEditor({
  session,
  sessionIndex,
  totalSessions,
  weekId,
  allWeeks,
  allSessions,
  onUpdateSession,
  onUpdateScheduledDays,
  onDeleteSession,
  onAddExercise,
  onUpdateExercise,
  onDeleteExercise,
  onMoveSessionUp,
  onMoveSessionDown,
  onMoveSessionToWeek,
  onCopySessionToWeek,
  onMoveExerciseUp,
  onMoveExerciseDown,
  onMoveExerciseToSession,
  onCopyExerciseToSession,
}: SessionEditorProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(session.name);
  const [isSaving, setIsSaving] = useState(false);
  const [showContextMenu, setShowContextMenu] = useState(false);

  // Sync local name state when session.name changes from outside
  useEffect(() => {
    setName(session.name);
  }, [session.name]);

  const handleSave = async () => {
    if (name.trim() && name !== session.name) {
      await onUpdateSession(session.id, name.trim());
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      setName(session.name);
      setIsEditing(false);
    }
  };

  const handleScheduleChange = async (days: number[]) => {
    setIsSaving(true);
    try {
      await onUpdateScheduledDays(session.id, days);
    } finally {
      setIsSaving(false);
    }
  };

  // Move targets: other weeks (to end of their session list)
  const moveTargets: MoveTarget[] = allWeeks
    .filter(w => w.id !== weekId)
    .map(w => ({ id: w.id, label: w.label }));

  // Copy targets: all weeks
  const copyTargets: MoveTarget[] = allWeeks.map(w => ({ id: w.id, label: w.label }));

  return (
    <div className={styles.sessionCard}>
      <div className={styles.sessionHeader}>
        <div className={styles.sessionHeaderLeft}>
          <button
            onClick={() => setShowContextMenu(true)}
            className={styles.menuButton}
            title="Reorder options"
          >
            ⋮
          </button>
          {isEditing ? (
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={handleSave}
              onKeyDown={handleKeyDown}
              className={styles.sessionInput}
              autoFocus
            />
          ) : (
            <h3 className={styles.sessionName} onClick={() => setIsEditing(true)}>
              {session.name}
            </h3>
          )}
        </div>
        <div className={styles.sessionHeaderRight}>
          <button
            onClick={() => onAddExercise(session.id)}
            className={styles.addButton}
            title="Add Exercise"
          >
            + Exercise
          </button>
          <button
            onClick={() => onDeleteSession(session.id)}
            className={styles.deleteButton}
            title="Delete Session"
          >
            ×
          </button>
        </div>
      </div>

      <div className={styles.scheduleRow}>
        <span className={styles.scheduleLabel}>Schedule:</span>
        <DaySelector
          selectedDays={session.scheduledDays}
          onChange={handleScheduleChange}
          disabled={isSaving}
        />
      </div>

      <div className={styles.exercisesContainer}>
        <AnimatePresence mode="popLayout">
          {session.exercises && session.exercises.length > 0 ? (
            session.exercises.map((exercise, exerciseIndex) => (
              <ExerciseEditor
                key={exercise.id}
                exercise={exercise}
                exerciseIndex={exerciseIndex}
                totalExercises={session.exercises.length}
                sessionId={session.id}
                allSessions={allSessions}
                onUpdateExercise={onUpdateExercise}
                onDeleteExercise={onDeleteExercise}
                onMoveExerciseUp={onMoveExerciseUp}
                onMoveExerciseDown={onMoveExerciseDown}
                onMoveExerciseToSession={onMoveExerciseToSession}
                onCopyExerciseToSession={onCopyExerciseToSession}
              />
            ))
          ) : (
            <div className={styles.emptyState}>
              <p>No exercises yet. Click "+ Exercise" to add one.</p>
            </div>
          )}
        </AnimatePresence>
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
