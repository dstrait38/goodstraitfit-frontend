import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  getProgram,
  createWeek,
  updateWeek,
  deleteWeek,
  createSession,
  updateSession,
  deleteSession,
  createExercise,
  updateExercise,
  deleteExercise,
  reorderWeeks,
  reorderSessions,
  reorderExercises,
  copySession,
  updateProgram,
  type ProgramDetailResponse,
  type UpdateExerciseRequest,
  type ReorderItem,
  type SessionResponse,
} from '../lib/programBuilder';
import { getErrorMessage } from '../lib/api';
import WeekCalendarGrid from '../components/WeekCalendarGrid';
import SessionEditorModal from '../components/SessionEditorModal';
import ProgramPreview from '../components/ProgramPreview';
import ProgramInsights from '../components/ProgramInsights';
import { DatePickerInput } from '../components/DatePickerInput';
import styles from '../styles/ProgramBuilder.module.css';

export default function ProgramBuilder() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const programId = parseInt(id || '0');

  const [program, setProgram] = useState<ProgramDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);

  // Configure drag sensors - require 8px movement to start drag
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  // Get the active session being dragged (for DragOverlay)
  const activeSession: SessionResponse | null = activeSessionId
    ? program?.weeks?.flatMap(w => w.sessions || [])?.find(s => s.id === activeSessionId) || null
    : null;

  // Get the selected session for the modal
  const selectedSession = program?.weeks
    ?.flatMap(w => w.sessions || [])
    ?.find(wo => wo.id === selectedSessionId) || null;

  // Week reorder handlers
  const handleMoveWeekUp = useCallback(async (weekId: number) => {
    if (!program) return;
    const index = program.weeks.findIndex(w => w.id === weekId);
    if (index <= 0) return;

    // Capture previous state for rollback
    const previousWeeks = program.weeks;
    const newWeeks = [...program.weeks];
    [newWeeks[index - 1], newWeeks[index]] = [newWeeks[index], newWeeks[index - 1]];
    setProgram(prev => prev ? { ...prev, weeks: newWeeks } : null);

    const items: ReorderItem[] = newWeeks.map((week, i) => ({ id: week.id, orderIndex: i }));
    try {
      await reorderWeeks(programId, items);
    } catch (err) {
      setProgram(prev => prev ? { ...prev, weeks: previousWeeks } : null);
      alert(getErrorMessage(err, 'Failed to move week'));
    }
  }, [program, programId]);

  const handleMoveWeekDown = useCallback(async (weekId: number) => {
    if (!program) return;
    const index = program.weeks.findIndex(w => w.id === weekId);
    if (index === -1 || index >= program.weeks.length - 1) return;

    // Capture previous state for rollback
    const previousWeeks = program.weeks;
    const newWeeks = [...program.weeks];
    [newWeeks[index], newWeeks[index + 1]] = [newWeeks[index + 1], newWeeks[index]];
    setProgram(prev => prev ? { ...prev, weeks: newWeeks } : null);

    const items: ReorderItem[] = newWeeks.map((week, i) => ({ id: week.id, orderIndex: i }));
    try {
      await reorderWeeks(programId, items);
    } catch (err) {
      setProgram(prev => prev ? { ...prev, weeks: previousWeeks } : null);
      alert(getErrorMessage(err, 'Failed to move week'));
    }
  }, [program, programId]);

  const handleCopyWeek = useCallback(async (weekId: number) => {
    if (!program) return;
    const week = program.weeks.find(w => w.id === weekId);
    if (!week) return;

    try {
      // Create a new week with copied sessions
      const newWeek = await createWeek(programId, {
        label: `${week.label} (Copy)`,
      });

      // Copy all sessions to the new week
      for (const session of week.sessions) {
        await copySession(session.id, newWeek.id);
      }

      // Refresh program data
      const updatedProgram = await getProgram(programId);
      setProgram(updatedProgram);
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to copy week'));
    }
  }, [program, programId]);

  // Session copy handler
  const handleCopySession = useCallback(async (sessionId: number, targetWeekId: number, targetDayIndex: number) => {
    if (!program) return;

    try {
      // Copy the session to target week
      const copiedSession = await copySession(sessionId, targetWeekId);
      // Update the copied session's scheduled day
      const updatedCopiedSession = await updateSession(copiedSession.id, { scheduledDays: [targetDayIndex] });

      // Optimistic update instead of full refresh to avoid race conditions
      setProgram(prev => {
        if (!prev) return null;
        return {
          ...prev,
          weeks: prev.weeks.map(w =>
            w.id === targetWeekId
              ? { ...w, sessions: [...w.sessions, { ...copiedSession, ...updatedCopiedSession, scheduledDays: [targetDayIndex] }] }
              : w
          ),
        };
      });
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to copy session'));
    }
  }, [program]);

  // CRUD handlers
  const handleAddWeek = async () => {
    try {
      const newWeek = await createWeek(programId, {
        label: `Week ${(program?.weeks?.length || 0) + 1}`,
      });
      setProgram((prev) =>
        prev
          ? {
              ...prev,
              weeks: [...(prev.weeks || []), newWeek].sort((a, b) => a.orderIndex - b.orderIndex),
            }
          : null
      );
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to add week'));
    }
  };

  const handleUpdateWeek = async (weekId: number, label: string) => {
    try {
      const updated = await updateWeek(weekId, { label });
      setProgram((prev) =>
        prev
          ? {
              ...prev,
              weeks: prev.weeks?.map((w) =>
                w.id === weekId ? { ...w, ...updated, sessions: w.sessions } : w
              ),
            }
          : null
      );
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to update week'));
    }
  };

  const handleUpdateWeekDuration = async (weekId: number, durationWeeks: number) => {
    try {
      const updated = await updateWeek(weekId, { durationWeeks });
      setProgram((prev) =>
        prev
          ? {
              ...prev,
              weeks: prev.weeks?.map((w) =>
                w.id === weekId ? { ...w, durationWeeks: updated.durationWeeks, sessions: w.sessions } : w
              ),
            }
          : null
      );
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to update week duration'));
    }
  };

  const handleDeleteWeek = async (weekId: number) => {
    if (!confirm('Delete this week and all its sessions?')) return;
    try {
      await deleteWeek(weekId);
      setProgram((prev) =>
        prev
          ? {
              ...prev,
              weeks: prev.weeks?.filter((w) => w.id !== weekId),
            }
          : null
      );
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to delete week'));
    }
  };

  const handleAddSession = async (weekId: number, dayIndex?: number) => {
    try {
      const week = program?.weeks?.find((w) => w.id === weekId);
      // Generate smarter default session names
      const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      const sessionName = dayIndex !== undefined
        ? `${dayNames[dayIndex]} Workout`
        : `Session ${(week?.sessions?.length || 0) + 1}`;
      const newSession = await createSession(weekId, {
        name: sessionName,
        scheduledDays: dayIndex !== undefined ? [dayIndex] : [],
      });
      setProgram((prev) =>
        prev
          ? {
              ...prev,
              weeks: prev.weeks?.map((w) =>
                w.id === weekId
                  ? {
                      ...w,
                      sessions: [...(w.sessions || []), newSession].sort(
                        (a, b) => a.orderIndex - b.orderIndex
                      ),
                    }
                  : w
              ),
            }
          : null
      );
      // Open the session detail modal for the new session
      if (dayIndex !== undefined) {
        setSelectedSessionId(newSession.id);
      }
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to add session'));
    }
  };

  const handleUpdateSession = async (sessionId: number, name: string) => {
    try {
      const updated = await updateSession(sessionId, { name });
      setProgram((prev) =>
        prev
          ? {
              ...prev,
              weeks: prev.weeks?.map((w) => ({
                ...w,
                sessions: w.sessions?.map((wo) =>
                  wo.id === sessionId ? { ...wo, ...updated, exercises: wo.exercises } : wo
                ),
              })),
            }
          : null
      );
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to update session'));
    }
  };

  const handleDeleteSession = async (sessionId: number) => {
    if (!confirm('Delete this session and all its exercises?')) return;
    try {
      await deleteSession(sessionId);
      setProgram((prev) =>
        prev
          ? {
              ...prev,
              weeks: prev.weeks?.map((w) => ({
                ...w,
                sessions: w.sessions?.filter((wo) => wo.id !== sessionId),
              })),
            }
          : null
      );
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to delete session'));
    }
  };

  const handleAddExercise = async (sessionId: number) => {
    try {
      const newExercise = await createExercise(sessionId, {
        name: 'New Exercise',
        exerciseType: 'resistance',
        resistanceFields: {
          sets: 3,
          reps: 10,
        },
      });
      setProgram((prev) =>
        prev
          ? {
              ...prev,
              weeks: prev.weeks?.map((w) => ({
                ...w,
                sessions: w.sessions?.map((wo) =>
                  wo.id === sessionId
                    ? {
                        ...wo,
                        exercises: [...(wo.exercises || []), newExercise].sort(
                          (a, b) => a.orderIndex - b.orderIndex
                        ),
                      }
                    : wo
                ),
              })),
            }
          : null
      );
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to add exercise'));
    }
  };

  const handleUpdateExercise = async (exerciseId: number, data: UpdateExerciseRequest) => {
    try {
      const updated = await updateExercise(exerciseId, data);
      setProgram((prev) =>
        prev
          ? {
              ...prev,
              weeks: prev.weeks?.map((w) => ({
                ...w,
                sessions: w.sessions?.map((wo) => ({
                  ...wo,
                  exercises: wo.exercises?.map((ex) => (ex.id === exerciseId ? updated : ex)),
                })),
              })),
            }
          : null
      );
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to update exercise'));
    }
  };

  const handleDeleteExercise = async (exerciseId: number) => {
    if (!confirm('Delete this exercise?')) return;
    try {
      await deleteExercise(exerciseId);
      setProgram((prev) =>
        prev
          ? {
              ...prev,
              weeks: prev.weeks?.map((w) => ({
                ...w,
                sessions: w.sessions?.map((wo) => ({
                  ...wo,
                  exercises: wo.exercises?.filter((ex) => ex.id !== exerciseId),
                })),
              })),
            }
          : null
      );
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to delete exercise'));
    }
  };

  const handleReorderExercises = useCallback(async (items: ReorderItem[]) => {
    if (!program || !selectedSessionId) return;

    // Find the session and reorder exercises optimistically
    const session = program.weeks
      ?.flatMap(w => w.sessions)
      ?.find(s => s.id === selectedSessionId);
    if (!session) return;

    const previousExercises = [...session.exercises];

    // Build new exercises array based on the new order
    const exerciseMap = new Map(session.exercises.map(ex => [ex.id, ex]));
    const newExercises = items
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map(item => exerciseMap.get(item.id))
      .filter((ex): ex is NonNullable<typeof ex> => ex !== undefined);

    // Optimistic update
    setProgram((prev) =>
      prev
        ? {
            ...prev,
            weeks: prev.weeks?.map((w) => ({
              ...w,
              sessions: w.sessions?.map((wo) =>
                wo.id === selectedSessionId
                  ? { ...wo, exercises: newExercises }
                  : wo
              ),
            })),
          }
        : null
    );

    try {
      await reorderExercises(items);
    } catch (err) {
      // Rollback
      setProgram((prev) =>
        prev
          ? {
              ...prev,
              weeks: prev.weeks?.map((w) => ({
                ...w,
                sessions: w.sessions?.map((wo) =>
                  wo.id === selectedSessionId
                    ? { ...wo, exercises: previousExercises }
                    : wo
                ),
              })),
            }
          : null
      );
      alert(getErrorMessage(err, 'Failed to reorder exercises'));
    }
  }, [program, selectedSessionId]);

  // Program settings handlers
  const handleUpdateStartDate = async (startDate: string | null) => {
    if (!program) return;
    try {
      await updateProgram(programId, { startDate });
      setProgram((prev) => prev ? { ...prev, startDate } : null);
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to update start date'));
    }
  };

  const handleUpdateRepeats = async (repeats: boolean) => {
    if (!program) return;
    try {
      await updateProgram(programId, { repeats });
      setProgram((prev) => prev ? { ...prev, repeats } : null);
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to update repeat setting'));
    }
  };

  // Drag and drop handlers
  const handleDragStart = useCallback((event: DragStartEvent) => {
    const activeId = String(event.active.id);
    if (activeId.startsWith('session-')) {
      const sessionId = parseInt(activeId.replace('session-', ''));
      setActiveSessionId(sessionId);
    }
  }, []);

  const handleDragEnd = useCallback(async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveSessionId(null);

    if (!over || !program) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    // Handle session drag
    if (activeId.startsWith('session-')) {
      const sessionId = parseInt(activeId.replace('session-', ''));

      // Find source week and session
      let sourceWeekId: number | null = null;
      let sourceSession: SessionResponse | null = null;
      for (const week of program.weeks) {
        const session = week.sessions.find(s => s.id === sessionId);
        if (session) {
          sourceWeekId = week.id;
          sourceSession = session;
          break;
        }
      }
      if (!sourceWeekId || !sourceSession) return;

      // Determine target from over data
      const overData = over.data.current as { weekId?: number; dayIndex?: number } | undefined;

      // If dropped on a day column
      if (overId.startsWith('day-') && overData?.weekId && overData?.dayIndex !== undefined) {
        const targetWeekId = overData.weekId;
        const targetDayIndex = overData.dayIndex;
        const sourceDayIndex = sourceSession.scheduledDays?.[0] ?? -1;

        // Same day and same week - no change needed
        if (targetWeekId === sourceWeekId && targetDayIndex === sourceDayIndex) {
          return;
        }

        // Moving to different day or week
        const previousWeeks = [...program.weeks];

        // Update scheduledDays for the session
        const updatedSession = { ...sourceSession, scheduledDays: [targetDayIndex] };

        // Build new weeks array
        const newWeeks = program.weeks.map(w => {
          if (w.id === sourceWeekId && sourceWeekId !== targetWeekId) {
            // Remove from source week
            return { ...w, sessions: w.sessions.filter(s => s.id !== sessionId) };
          }
          if (w.id === targetWeekId) {
            if (sourceWeekId === targetWeekId) {
              // Same week, just update the session
              return {
                ...w,
                sessions: w.sessions.map(s => s.id === sessionId ? updatedSession : s)
              };
            } else {
              // Different week, add the session
              return { ...w, sessions: [...w.sessions, updatedSession] };
            }
          }
          return w;
        });

        // Optimistic update
        setProgram(prev => prev ? { ...prev, weeks: newWeeks } : null);

        try {
          // Update session's scheduledDays
          await updateSession(sessionId, { scheduledDays: [targetDayIndex] });

          // If cross-week move, also update the parent
          if (sourceWeekId !== targetWeekId) {
            const targetWeek = newWeeks.find(w => w.id === targetWeekId);
            const items: ReorderItem[] = (targetWeek?.sessions || []).map((s, i) => ({
              id: s.id,
              orderIndex: i,
              parentId: s.id === sessionId ? targetWeekId : undefined,
            }));
            await reorderSessions(items);
          }
        } catch (err) {
          // Rollback
          setProgram(prev => prev ? { ...prev, weeks: previousWeeks } : null);
          alert(getErrorMessage(err, 'Failed to move session'));
        }
        return;
      }

      // If dropped on another session
      if (overId.startsWith('session-')) {
        const overSessionId = parseInt(overId.replace('session-', ''));
        if (sessionId === overSessionId) return;

        // Find target session and its week
        let targetWeekId: number | null = null;
        let targetSession: SessionResponse | null = null;
        for (const week of program.weeks) {
          const session = week.sessions.find(s => s.id === overSessionId);
          if (session) {
            targetWeekId = week.id;
            targetSession = session;
            break;
          }
        }
        if (!targetWeekId || !targetSession) return;

        const previousWeeks = [...program.weeks];

        if (sourceWeekId === targetWeekId) {
          // Same week - reorder within
          const week = program.weeks.find(w => w.id === sourceWeekId);
          if (!week) return;

          const sessions = [...week.sessions];
          const oldIndex = sessions.findIndex(s => s.id === sessionId);
          const newIndex = sessions.findIndex(s => s.id === overSessionId);

          // Move session to new position
          const [removed] = sessions.splice(oldIndex, 1);
          sessions.splice(newIndex, 0, removed);

          const newWeeks = program.weeks.map(w =>
            w.id === sourceWeekId ? { ...w, sessions } : w
          );

          setProgram(prev => prev ? { ...prev, weeks: newWeeks } : null);

          const items: ReorderItem[] = sessions.map((s, i) => ({
            id: s.id,
            orderIndex: i,
          }));

          try {
            await reorderSessions(items);
          } catch (err) {
            setProgram(prev => prev ? { ...prev, weeks: previousWeeks } : null);
            alert(getErrorMessage(err, 'Failed to reorder sessions'));
          }
        } else {
          // Cross-week move - move session to target session's position
          const targetWeek = program.weeks.find(w => w.id === targetWeekId);
          if (!targetWeek?.sessions) return;

          const targetIndex = targetWeek.sessions.findIndex(s => s.id === overSessionId);

          // Update session to target's day
          const updatedSession = {
            ...sourceSession,
            scheduledDays: targetSession.scheduledDays
          };

          const newWeeks = program.weeks.map(w => {
            if (w.id === sourceWeekId) {
              return { ...w, sessions: w.sessions.filter(s => s.id !== sessionId) };
            }
            if (w.id === targetWeekId) {
              const newSessions = [...w.sessions];
              newSessions.splice(targetIndex, 0, updatedSession);
              return { ...w, sessions: newSessions };
            }
            return w;
          });

          setProgram(prev => prev ? { ...prev, weeks: newWeeks } : null);

          try {
            await updateSession(sessionId, { scheduledDays: targetSession.scheduledDays });

            const updatedTargetWeek = newWeeks.find(w => w.id === targetWeekId);
            const items: ReorderItem[] = (updatedTargetWeek?.sessions || []).map((s, i) => ({
              id: s.id,
              orderIndex: i,
              parentId: s.id === sessionId ? targetWeekId : undefined,
            }));
            await reorderSessions(items);
          } catch (err) {
            setProgram(prev => prev ? { ...prev, weeks: previousWeeks } : null);
            alert(getErrorMessage(err, 'Failed to move session'));
          }
        }
      }
    }
  }, [program]);

  const handleDragCancel = useCallback(() => {
    setActiveSessionId(null);
  }, []);

  // Fetch program data
  useEffect(() => {
    const fetchProgram = async () => {
      try {
        const data = await getProgram(programId);
        setProgram(data);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load program'));
      }
    };

    if (programId) {
      fetchProgram();
    }
  }, [programId]);

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <h2>Unable to load program</h2>
        <p>{error}</p>
        <button onClick={() => navigate('/dashboard')} className={styles.backButton}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (!program) {
    return (
      <div className={styles.builderContainer}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <button onClick={() => navigate('/dashboard')} className={styles.backButton}>
              ← Back
            </button>
            <h1 className={styles.routineName}>Loading...</h1>
          </div>
        </header>
        <div className={styles.splitView}>
          <div className={styles.editorPanel}>
            <div className={styles.editorContent}>
              <p style={{ textAlign: 'center', padding: '2rem', color: '#86868b' }}>
                Loading your program...
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.builderContainer}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <button onClick={() => navigate('/dashboard')} className={styles.backButton}>
            ← Back
          </button>
          <div>
            <h1 className={styles.routineName}>{program.name}</h1>
            <p className={styles.headerSubtext}>Building your fitness journey</p>
          </div>
        </div>
      </header>

      {/* Split view layout */}
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className={styles.splitView}>
          {/* Left side - Builder/Editor */}
          <div className={styles.editorPanel}>
            <div className={styles.editorContent}>
              {program.weeks && program.weeks.length > 0 ? (
                <>
                  <AnimatePresence mode="popLayout">
                    {program.weeks.map((week, weekIndex) => (
                      <WeekCalendarGrid
                        key={week.id}
                        week={week}
                        weekIndex={weekIndex}
                        totalWeeks={program.weeks.length}
                        allWeeks={program.weeks}
                        routineStartDate={program.startDate}
                        onUpdateWeek={handleUpdateWeek}
                        onUpdateWeekDuration={handleUpdateWeekDuration}
                        onDeleteWeek={handleDeleteWeek}
                        onAddWorkout={handleAddSession}
                        onUpdateWorkout={handleUpdateSession}
                        onDeleteWorkout={handleDeleteSession}
                        onMoveWeekUp={handleMoveWeekUp}
                        onMoveWeekDown={handleMoveWeekDown}
                        onCopyWeek={handleCopyWeek}
                        onCopySession={handleCopySession}
                        onOpenWorkoutDetail={(sessionId) => setSelectedSessionId(sessionId)}
                      />
                    ))}
                  </AnimatePresence>
                  <button onClick={handleAddWeek} className={styles.addWeekButton}>
                    + Add Week
                  </button>
                </>
              ) : (
                <div className={styles.emptyState}>
                  <h2>Start Building Your Program</h2>
                  <p>Add weeks, sessions, and exercises to create your perfect training plan.</p>
                  <button onClick={handleAddWeek} className={styles.addButton}>
                    + Add Week
                  </button>
                </div>
              )}
            </div>
          </div>

        {/* Right side - Preview */}
          <div className={styles.previewPanel}>
            <div className={styles.previewHeader}>
              <h3>Preview</h3>
            </div>
            <div className={styles.previewContent}>
              <ProgramInsights program={program} />
              <ProgramPreview program={program} />
            </div>
          </div>
        </div>

        {/* Drag overlay - shows a preview of the dragged item */}
        <DragOverlay>
          {activeSession && (
            <div className={styles.dragOverlay}>
              <div className={styles.dragOverlayContent}>
                <span className={styles.dragOverlayName}>{activeSession.name}</span>
                <span className={styles.dragOverlayCount}>
                  {activeSession.exercises?.length || 0} exercise{(activeSession.exercises?.length || 0) !== 1 ? 's' : ''}
                </span>
              </div>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Program scheduling settings bar - fixed at bottom when multiple weeks exist */}
      {program.weeks && program.weeks.length > 1 && (
        <div className={styles.settingsBar}>
          <div className={styles.settingsBarContent}>
            <span className={styles.settingsBarLabel}>Schedule:</span>
            <div className={styles.settingGroup}>
              <label className={styles.settingLabel}>Start Date</label>
              <DatePickerInput
                value={program.startDate ?? null}
                onChange={handleUpdateStartDate}
              />
            </div>
            <div className={styles.settingGroup}>
              <label className={styles.toggleLabel}>
                <input
                  type="checkbox"
                  checked={program.repeats}
                  onChange={(e) => handleUpdateRepeats(e.target.checked)}
                  className={styles.toggleCheckbox}
                />
                <span className={styles.toggleText}>Repeat after completion</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Session Editor Modal */}
      <SessionEditorModal
        session={selectedSession}
        isOpen={selectedSessionId !== null}
        onClose={() => setSelectedSessionId(null)}
        onUpdateSession={handleUpdateSession}
        onAddExercise={handleAddExercise}
        onUpdateExercise={handleUpdateExercise}
        onDeleteExercise={handleDeleteExercise}
        onReorderExercises={handleReorderExercises}
      />
    </div>
  );
}
