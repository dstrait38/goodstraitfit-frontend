import { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { SessionResponse, WeekResponse, UpdateExerciseRequest } from '../lib/programBuilder';
import ExerciseEditor, { type ExerciseEditorRef, type SessionInfo } from './ExerciseEditor';
import styles from '../styles/SessionDetailModal.module.css';

interface SessionDetailModalProps {
  session: SessionResponse | null;
  isOpen: boolean;
  onClose: () => void;
  allWeeks: WeekResponse[];
  onUpdateSession: (sessionId: number, name: string) => Promise<void>;
  onAddExercise: (sessionId: number) => Promise<void>;
  onUpdateExercise: (exerciseId: number, data: UpdateExerciseRequest) => Promise<void>;
  onDeleteExercise: (exerciseId: number) => Promise<void>;
  onMoveExerciseUp: (exerciseId: number, sessionId: number) => Promise<void>;
  onMoveExerciseDown: (exerciseId: number, sessionId: number) => Promise<void>;
  onMoveExerciseToSession: (exerciseId: number, sourceSessionId: number, targetSessionId: number, position: number) => Promise<void>;
  onCopyExerciseToSession: (exerciseId: number, targetSessionId: number) => Promise<void>;
}

/**
 * SessionDetailModal - Modal for viewing and editing a session's exercises.
 *
 * Features:
 * - Inline session name editing
 * - List of exercises with full editing capability
 * - Auto-save: All unsaved exercise changes are saved when the modal closes
 *
 * Auto-save is implemented by maintaining refs to all ExerciseEditor components
 * and calling their saveIfDirty() methods before executing the close.
 */
export default function SessionDetailModal({
  session,
  isOpen,
  onClose,
  allWeeks,
  onUpdateSession,
  onAddExercise,
  onUpdateExercise,
  onDeleteExercise,
  onMoveExerciseUp,
  onMoveExerciseDown,
  onMoveExerciseToSession,
  onCopyExerciseToSession,
}: SessionDetailModalProps) {
  const [name, setName] = useState(session?.name || '');
  const [isEditingName, setIsEditingName] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  /**
   * Map of exercise IDs to their editor refs.
   * Used to trigger auto-save on all exercises when the modal closes.
   */
  const exerciseRefs = useRef<Map<number, ExerciseEditorRef>>(new Map());

  /**
   * Sets a ref for an exercise editor. Called via callback ref on each ExerciseEditor.
   * Handles both setting and clearing refs as exercises are mounted/unmounted.
   */
  const setExerciseRef = useCallback((exerciseId: number, ref: ExerciseEditorRef | null) => {
    if (ref) {
      exerciseRefs.current.set(exerciseId, ref);
    } else {
      exerciseRefs.current.delete(exerciseId);
    }
  }, []);

  /**
   * Saves all dirty exercises. Used both on manual close and component unmount.
   */
  const saveAllDirtyExercises = useCallback(async () => {
    const savePromises = Array.from(exerciseRefs.current.values()).map(
      ref => ref.saveIfDirty().catch(() => {
        // Silently handle individual save failures
      })
    );
    await Promise.all(savePromises);
  }, []);

  /**
   * Saves all dirty exercises and then closes the modal.
   * This ensures no work is lost when the user clicks the X or backdrop.
   */
  const handleClose = useCallback(async () => {
    if (isClosing) return; // Prevent double-close
    setIsClosing(true);

    try {
      await saveAllDirtyExercises();
    } finally {
      setIsClosing(false);
      onClose();
    }
  }, [isClosing, onClose, saveAllDirtyExercises]);

  /**
   * Auto-save on unmount (e.g., when user navigates away while modal is open).
   * This catches the case where the user clicks "← Back" without closing the modal.
   */
  useEffect(() => {
    return () => {
      // Fire-and-forget save on unmount - we can't await in cleanup
      saveAllDirtyExercises();
    };
  }, [saveAllDirtyExercises]);

  // Update local name when session changes
  useEffect(() => {
    if (session) {
      setName(session.name);
    }
  }, [session]);

  if (!isOpen || !session) return null;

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

  // Get all sessions across all weeks for exercise move/copy targets
  const allSessions: SessionInfo[] = allWeeks.flatMap(w =>
    (w.sessions || []).map(s => ({
      weekId: w.id,
      weekLabel: w.label,
      sessionId: s.id,
      sessionName: s.name,
      scheduledDays: s.scheduledDays || [],
    }))
  );

  const exercises = session.exercises || [];

  return (
    <div className={styles.backdrop} onClick={handleClose}>
      <motion.div
        className={styles.modal}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ duration: 0.2 }}
      >
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            {isEditingName ? (
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={handleSaveName}
                onKeyDown={handleKeyDown}
                className={styles.nameInput}
                autoFocus
              />
            ) : (
              <h2
                className={styles.sessionName}
                onClick={() => setIsEditingName(true)}
                title="Click to edit"
              >
                {session.name}
              </h2>
            )}
            <span className={styles.exerciseCount}>
              {exercises.length} exercise{exercises.length !== 1 ? 's' : ''}
            </span>
          </div>
          <button
            className={styles.closeButton}
            onClick={handleClose}
            disabled={isClosing}
            title={isClosing ? 'Saving...' : 'Close'}
          >
            {isClosing ? '...' : '×'}
          </button>
        </div>

        <div className={styles.content}>
          {exercises.length > 0 ? (
            <AnimatePresence mode="popLayout">
              {exercises.map((exercise, index) => (
                <ExerciseEditor
                  key={exercise.id}
                  ref={(ref) => setExerciseRef(exercise.id, ref)}
                  exercise={exercise}
                  exerciseIndex={index}
                  totalExercises={exercises.length}
                  sessionId={session.id}
                  allSessions={allSessions}
                  onUpdateExercise={onUpdateExercise}
                  onDeleteExercise={onDeleteExercise}
                  onMoveExerciseUp={onMoveExerciseUp}
                  onMoveExerciseDown={onMoveExerciseDown}
                  onMoveExerciseToSession={onMoveExerciseToSession}
                  onCopyExerciseToSession={onCopyExerciseToSession}
                />
              ))}
            </AnimatePresence>
          ) : (
            <div className={styles.emptyState}>
              <p>No exercises yet. Add your first exercise to get started.</p>
            </div>
          )}
        </div>

        <div className={styles.footer}>
          <button
            className={styles.addExerciseButton}
            onClick={() => onAddExercise(session.id)}
          >
            + Add Exercise
          </button>
        </div>
      </motion.div>
    </div>
  );
}
